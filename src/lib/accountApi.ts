import { normalizeEmail, providerName } from "@domain/account";
import { requestAppleCredential } from "./appleAuth";
import { clearRescueDismissedDay } from "./rescueStorage";
import { clearDayStartRunDay } from "./dayStartStorage";
import { clearProfilePhoto } from "./profilePhoto";
import { clearRolloverDismissedDay } from "./rolloverStorage";
import { ensureSession, supabase } from "./supabase";
import { clearKeptResetTasks } from "./weeklyResetStorage";
import { localized, msg } from "../i18n";

// The only file that talks to Supabase about accounts. PaceTasks is
// passwordless: an account is an email proven with a one-time code, or an Apple
// ID proven by Apple. Signing up attaches that proof to the anonymous user the
// phone already has, so every task made before signing up stays with the account.

export interface Profile {
  user_id: string;
  first_name: string;
  last_name: string;
  marketing_opt_in: boolean; // consent to tips and product news by email; off unless the user turned it on
  marketing_opt_in_at: string | null; // when that consent was given; kept by the database
  created_at: string;
  updated_at: string;
}

export type ProfileInput = Pick<Profile, "first_name" | "last_name" | "marketing_opt_in">;

// "sign_up" turns this phone's anonymous user into an account; "sign_in" opens an existing account.
export type AccountMode = "sign_up" | "sign_in";

// How a provider sign-in ended: "linked" made this phone's user an account (tasks kept),
// "signed_in" opened an account that already existed, "canceled" means the user closed the provider's screen.
export type ProviderOutcome = "linked" | "signed_in" | "canceled";

export type AccountErrorCode =
  | "email_taken"
  | "no_account"
  | "wrong_code"
  | "too_many_requests"
  | "apple_failed"
  | "network"
  | "unknown";

// An account failure the UI can show as-is: `message` is user-facing.
export class AccountError extends Error {
  constructor(
    readonly code: AccountErrorCode,
    message: string
  ) {
    super(message);
    this.name = "AccountError";
  }
}

const ERROR_MESSAGES: Record<AccountErrorCode, string> = localized({
  email_taken: msg("That email already has an account. Sign in instead."),
  no_account: msg("There's no account with that email. Create one instead."),
  wrong_code: msg("That code is wrong or has expired. Check it or ask for a new one."),
  too_many_requests: msg("Too many tries. Wait a minute, then try again."),
  apple_failed: msg("Sign in with Apple didn't work. Try again, or use your email instead."),
  network: msg("Couldn't reach the server. Check your connection and try again."),
  unknown: msg("Something went wrong. Try again."),
});

// Supabase's own error codes (and, for older servers, HTTP statuses) mapped onto ours.
const SUPABASE_ERROR_CODES: Record<string, AccountErrorCode> = {
  email_exists: "email_taken",
  user_already_exists: "email_taken",
  otp_disabled: "no_account", // signInWithOtp without sign-up, for an email that has no user
  user_not_found: "no_account",
  otp_expired: "wrong_code",
  invalid_credentials: "wrong_code",
  over_email_send_rate_limit: "too_many_requests",
  over_request_rate_limit: "too_many_requests",
};
// Link failures that mean "this Apple ID, or its email, already has an account": that account is opened instead.
const EXISTING_ACCOUNT_CODES = new Set(["identity_already_exists", "email_exists"]);
const HTTP_TOO_MANY_REQUESTS = 429;
const NETWORK_FAILURE_PATTERN = /network request failed|failed to fetch|load failed/i;

// `fallback` is what a failure is called when nothing more specific is known about it.
function toAccountError(action: string, error: unknown, fallback: AccountErrorCode = "unknown"): AccountError {
  console.warn(`[accountApi] ${action} failed`, error);
  const { code, status, name, message } = (error ?? {}) as {
    code?: string;
    status?: number;
    name?: string;
    message?: string;
  };
  // Auth calls name a dropped connection; database calls only carry fetch's own message.
  const isNetworkFailure = name === "AuthRetryableFetchError" || NETWORK_FAILURE_PATTERN.test(message ?? "");
  const mapped: AccountErrorCode =
    (code && SUPABASE_ERROR_CODES[code]) ||
    (status === HTTP_TOO_MANY_REQUESTS ? "too_many_requests" : isNetworkFailure ? "network" : fallback);
  return new AccountError(mapped, ERROR_MESSAGES[mapped]);
}

// Emails a one-time code to prove the address: for sign-up it is the "confirm
// your email" of the current user, for sign-in a login code for an existing account.
// Sign-up details travel in the user's metadata, so the profile can still be
// created if the app is closed between sending the code and entering it.
// Resolves "confirmed" when the project doesn't ask for email confirmation and
// the address was accepted on the spot, so there is no code to wait for.
export async function requestEmailCode(
  mode: AccountMode,
  email: string,
  details?: ProfileInput
): Promise<"code_sent" | "confirmed"> {
  const address = normalizeEmail(email);
  if (mode === "sign_in") {
    const { error } = await supabase.auth.signInWithOtp({ email: address, options: { shouldCreateUser: false } });
    if (error) throw toAccountError("request sign_in code", error);
    return "code_sent";
  }

  const { data, error } = await supabase.auth.updateUser({ email: address, data: details });
  if (error) throw toAccountError("request sign_up code", error);
  return data.user?.email === address ? "confirmed" : "code_sent";
}

// Reads the sign-up details back from a user's metadata; null when they are missing or incomplete.
export function profileInputFromMetadata(metadata: Record<string, unknown> | undefined): ProfileInput | null {
  const { first_name, last_name, marketing_opt_in } = metadata ?? {};
  if (typeof first_name !== "string" || typeof last_name !== "string") return null;
  if (!first_name.trim() || !last_name.trim()) return null;
  return { first_name, last_name, marketing_opt_in: marketing_opt_in === true };
}

// Checks the code. On success the session belongs to the verified account:
// the same user as before for sign-up, the existing account's user for sign-in.
export async function verifyEmailCode(mode: AccountMode, email: string, code: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({
    email: normalizeEmail(email),
    token: code,
    type: mode === "sign_up" ? "email_change" : "email",
  });
  if (error) throw toAccountError(`verify ${mode} code`, error);
}

// Signs in with the phone's Apple ID. An anonymous user becomes the account
// (their tasks stay); if that Apple ID already has an account, that one opens
// instead and this phone's unsaved tasks stay behind, as with an email sign-in.
// Apple shares the name only the first time, so it is stored on the user at
// once: useAccount creates the profile from it, as it does for an email sign-up.
// `typedDetails` is what the sign-up form holds, used when Apple sends no name; null when signing in.
export async function signInWithApple(typedDetails: ProfileInput | null): Promise<ProviderOutcome> {
  let credential;
  try {
    credential = await requestAppleCredential();
  } catch (e) {
    throw toAccountError("request Apple credential", e, "apple_failed");
  }
  if (!credential) return "canceled";

  const idToken = { provider: "apple", token: credential.identityToken, nonce: credential.rawNonce };
  const { data: current } = await supabase.auth.getSession();
  let outcome: ProviderOutcome = "signed_in";

  if (current.session?.user.is_anonymous) {
    const { error } = await supabase.auth.linkIdentity(idToken);
    if (!error) outcome = "linked";
    else if (!EXISTING_ACCOUNT_CODES.has(error.code ?? "")) throw toAccountError("link Apple ID", error, "apple_failed");
    else console.log(`[accountApi] Apple ID already has an account (${error.code}); signing in to it`);
  }
  if (outcome === "signed_in") {
    const { error } = await supabase.auth.signInWithIdToken(idToken);
    if (error) throw toAccountError("sign in with Apple", error, "apple_failed");
  }
  console.log(`[accountApi] Apple sign-in finished: ${outcome}`);

  // From here the user is signed in, so a name that fails to save must not report the sign-in as failed.
  const appleName = providerName(credential.givenName, credential.familyName);
  const typedName = providerName(typedDetails?.first_name, typedDetails?.last_name);
  const name = appleName ?? typedName;
  if (name) {
    const details: ProfileInput = {
      first_name: name.firstName,
      last_name: name.lastName,
      marketing_opt_in: typedDetails?.marketing_opt_in === true,
    };
    const { error } = await supabase.auth.updateUser({ data: details });
    if (error) console.warn("[accountApi] saving the Apple name failed; the account has no profile yet", error);
  }
  return outcome;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw toAccountError("fetch profile", error);
  return data;
}

// Creates or updates the signed-in user's profile; only a verified account may (row-level security).
export async function saveProfile(userId: string, input: ProfileInput): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ user_id: userId, ...input })
    .select()
    .single();
  if (error) throw toAccountError("save profile", error);
  return data;
}

// Leaves the account on this phone and starts a fresh anonymous session, so the
// app keeps working. The account and its tasks stay on the server, and the
// user's other devices stay signed in (the default scope would sign them all out).
// A "local" sign-out clears this phone's session even when the request never
// reached the server, so a dropped connection is not a failure: the phone is
// signed out either way. Offline, the fresh session cannot start yet; the app's
// own "couldn't connect" screen says so and retries.
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    const accountError = toAccountError("sign out", error);
    if (accountError.code !== "network") throw accountError;
    console.warn("[accountApi] signed out on this phone only: the server could not be reached");
  }
  // The photo belongs to the person who signed out, not to whoever uses the phone next.
  await clearProfilePhoto();
  try {
    await ensureSession();
  } catch (e) {
    console.warn("[accountApi] starting a fresh session after sign-out failed; retried from the session screen", e);
  }
}

// Erases the current user and everything they own on the server, then starts this
// phone again as a fresh anonymous user. Works with or without an account; cannot be undone.
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc("delete_account");
  if (error) throw toAccountError("delete account", error);
  console.log("[accountApi] account deleted");

  // From here the deletion has happened, so nothing below may report it as failed.
  // The user no longer exists on the server: only this phone's copy of the session is cleared.
  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) console.warn("[accountApi] clearing the session after deletion failed", signOutError);
  await Promise.all([
    clearRolloverDismissedDay(),
    clearRescueDismissedDay(),
    clearKeptResetTasks(),
    clearDayStartRunDay(),
    clearProfilePhoto(),
  ]);
  try {
    await ensureSession();
  } catch (e) {
    console.warn("[accountApi] starting a fresh session after deletion failed; retried when the app is next opened", e);
  }
}
