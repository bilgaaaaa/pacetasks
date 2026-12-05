# PaceTasks

> Tell me what I need to do. PaceTasks figures out how to fit it into my life.

PaceTasks is a task app for iPhone for people who work a fixed schedule and want
to capture personal tasks the moment they think of them, then get them done
before or after work. It plans around the time and energy you really have, and
you compete only with your own past pace.

- **App:** Expo SDK 58 (React Native 0.88, TypeScript); uses the iOS scene life cycle, which apps built with Xcode 27 need to launch
- **Backend:** Supabase (Postgres with row-level security, Auth, Realtime, one Edge Function)
- **Status:** ready for the first TestFlight build; iPhone only for v1

## Contents

1. [What the app does](#what-the-app-does)
2. [Quick start](#quick-start)
3. [Set up Supabase](#set-up-supabase)
4. [Brain Dump backend](#brain-dump-backend)
5. [Tests](#tests)
6. [Web demo](#web-demo)
7. [Build for TestFlight and the App Store](#build-for-testflight-and-the-app-store)
   - [PaceTasks Pro](#pacetasks-pro)
8. [Privacy policy and support page](#privacy-policy-and-support-page)
9. [Project structure](#project-structure)
10. [Working together](#working-together)
11. [Troubleshooting](#troubleshooting)

## What the app does

### Today

- **Hero card** — an encouraging line taken from the real state of your day
  ("2 tasks take 5 minutes or less. One is a great start."), the totals, and
  one button: **Pick my next task**.
- **Pick my next task** — opens two helpers. Neither uses AI.
  - **Decide for me** shows a single task: a quick win while there is one, then
    whatever matters most.
    **Done** logs how long it took and offers the next one; **Not now** skips it.
  - **Fit my time** asks how much time (5 min to 1 hour) and energy (low, normal,
    high) you have, then lists the tasks that fit back to back.
- **Week strip** — the week at a glance, with a dot under each day that has
  tasks dated there. Tap any day to show it in place of today, ‹ › for another
  week: a later day lists what is set for it, and tasks added while it shows
  are set for it; an earlier day lists what was finished. **Today** goes back.
  Swiping the list sideways turns one day at a time: left for the next day,
  right for the one before, up to three days either side of today. The list's
  heading reads "Today's plan", "Tomorrow's plan" or "The plan".
- **Calendars switch** — beside the greeting. Open: the day's events and
  reminders (Apple, Google and every account picked in the DeskFocus tab) show
  under their own heading next to the PaceTasks tasks; closed: only PaceTasks
  tasks. A reminder's circle checks it off in Reminders.
- **Carried over** — when earlier tasks are still open, one slim row
  ("4 tasks carried over · Review") proposes where each should go: Today,
  Tomorrow, the Weekend or Someday. Change any of them, then apply.
- **Quick filters** — All, Quick wins, Due today. The filter button next to
  them groups the list by size, place, category or time of day.
- **Add a task** — the bar at the bottom opens a short sheet: one card with
  the name and a row of pills (**day**, **duration**, **time**, and a small
  options pill for part of the day, category and energy). Each pill opens its
  own panel under the card, one at a time. With the name still empty, **your
  usuals** sit underneath: tasks you have done before, one tap to add (with
  Undo). A name you have used before fills in its usual details.
- **When** — pick a day from the next seven, or open **Whole month** for any
  later date. Or choose no exact day: **Any day** (stays on Today until done),
  **This week** or **Next week** (a deadline on that week's Sunday). A task set
  for one exact later day stays out of Today until that day; a task with a
  deadline shows on Today right away, because it can be done any day before it.
- **Start time and reminder** — the time pill sets an hour (arrows in
  5-minute steps, or one tap: In 1 hour, 09:00, 12:30, 18:00, 20:30) and a
  nudge before it starts (Off, at start, 5, 10, 15, 30 minutes or 1 hour; 10
  minutes by default). The time also places the task before or after work, and
  turns on its Focus session. iOS asks for notification permission the first
  time a reminder is picked.
- **Brain Dump** — the microphone button. Type or dictate everything on your
  mind in English, Italian, Turkish or a mix; PaceTasks shows the tasks it
  understood before anything is added.

### Getting tasks done

- **Range timer** — tap a task's minutes pill to count down from its usual
  longest time; it turns green once you pass its usual shortest time.
- **Focus sessions** — a task with a fixed start time gets a **Focus** pill
  that opens a Pomodoro countdown. Finishing logs the real minutes.
- **Quick wins** — tasks at or under your limit (5 minutes by default) get a
  highlighted pill.
- **Weekly Reset** — a link at the foot of Today, shown when tasks need a
  decision (overdue, moved twice or more, or undated for two weeks). It walks
  through them one at a time.
- **Someday** — park a task from its menu to take it out of your daily lists
  without deleting it.
- **Day cleared card** — appears once nothing is left, with today's count,
  minutes and streak.

### DeskFocus (iPhone tab)

- **Accounts** — **Apple Calendar and Reminders**: one tap connects iCloud and
  every calendar account on the iPhone. **Google Calendar** comes in through
  the Google account added to the iPhone (Settings › Calendar › Accounts); the
  tab shows which Google accounts are connected.
- **Calendars and reminder lists** — every one, grouped by account, with a switch:
  what the DeskFocus widget and Today's calendar switch show. Undated reminders on/off.
- **Widget look and focus length** — glass and accent colors, and the length ▶ uses.
  Colored glass always reads light on dark; **Clear glass** follows the iPhone's
  light or dark mode, with the accent in a deeper shade on light backgrounds.
- The gear on the widget opens this tab (`pacetasks://deskfocus-settings`).

### Pace

- **Your pace** — done today, minutes today, current and best streak, best day,
  estimate accuracy, a 13-week heatmap and a per-day history.
- **My Pace** — plain sentences about your own history: the hours in which you
  finish most, your strongest weekday, whether tasks take longer than you
  estimate. It stays quiet until you have completed 10 tasks.

### Settings

- **Account (optional)** — the app works with no login. Creating an account
  asks for first name, last name and email, then for the code emailed
  to you: no password. On iPhone, **Continue with Apple** does the same in one tap. Your existing tasks stay. Email tips are a separate
  switch that starts off.
- **Look** — theme (Match phone, Light, Dark) and colour theme (Sage, Pastel
  Night, Sunny). Sage also lets you pick an accent. These are saved on the phone.
- **Reminders** — a **daily check-in** at the time you choose, sent only when
  tasks are still open and without a sound, and **task reminders**: the nudge
  picked on each task with a start time (one switch turns them all off). Both
  are scheduled on the phone and planned a few days ahead, so they stop by
  themselves if the app stays closed.
- **Work schedule, timer chime, haptics, Pomodoro length.**
- **Your data** — privacy policy, help and support, and **Delete account**
  (or **Delete my data** before sign-up), which erases everything on the server.

### Behind the scenes

- **New version prompt** — when the app opens (and when it comes back, at most
  every 6 hours), it asks Apple's public App Store lookup which version is
  live. If it's newer than the one installed, a prompt shows what's new with
  **Update now** (opens the App Store page) and **Later** (quiet for 3 days for
  that version; a newer one shows at once). It needs no setup: it follows each
  release as soon as Apple approves it. TestFlight builds ahead of the store,
  the web demo and Expo Go never see it.
- **Live sync** — changes made elsewhere appear immediately through Supabase
  Realtime, and the list reloads when the app returns to the foreground.
- **When a task reminder fires** — a task set for a later day is reminded on
  that day; one with no day, a deadline or overdue on the next time its hour
  comes (today, or tomorrow once today's moment has passed), never after a
  deadline that is still ahead. Done or parked tasks are never reminded. The
  rule lives in `@domain/reminders`.
- **"Today" comes from the phone** — its local calendar day, never the server's.

## Quick start

Requires Node 18+ and the free **Expo Go** app on your phone.

```bash
npm install
cp .env.example .env      # then fill in the two values below
npx expo start -c
```

`.env` holds your Supabase project URL and publishable key:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
```

No quotes, no trailing slash on the URL. Scan the QR code with your phone's
camera (iOS) or the Expo Go app (Android). To run in a simulator instead, press
`i` (iOS, needs Xcode) or `a` (Android, needs Android Studio).

No Supabase project yet? The [web demo](#web-demo) runs without one.

## Set up Supabase

The free tier is enough. The database is managed with Supabase CLI migrations
in `supabase/migrations/`; the CLI is a dev dependency, so `npx supabase` works
after `npm install`.

1. Create a project at https://supabase.com.
2. Link this folder to it and apply the migrations:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   Run `npx supabase db push` again whenever you pull new migrations.
3. **Authentication → Sign In / Providers**: enable **Anonymous sign-ins**. The
   app signs each phone in anonymously, so there is no login wall.
4. **Settings → API Keys**: copy the **Project URL** and the **Publishable key**
   (`sb_publishable_...`) into `.env`. Never put the secret key in the app.

### Accounts (sign-up by email code)

1. **Authentication → Sign In / Providers → Email**: keep the Email provider
   and **Confirm email** on.
2. **Authentication → Emails → Templates**: PaceTasks asks for a code, so the
   code must be in the email. In both **Change Email Address** (sign-up) and
   **Magic Link** (sign-in), put `{{ .Token }}` in the body, for example
   `Your PaceTasks code: {{ .Token }}`. The default templates contain only a link.
   The emails PaceTasks uses are kept in `supabase/templates/` (`sign_up_code.html`
   and `sign_in_code.html`, each with its subject line on top): paste them in.
3. **Authentication → SMTP Settings**: Supabase's built-in sender is for testing
   only. Set a mail service before real users sign up.
4. **Authentication → Sign In / Providers → Email → Email OTP Length**: any
   value works (the app accepts 6 to 10 digits); 6 is the easiest to type.

### Sign in with Apple

Shown on iPhone only, under the email form. The app asks iOS for an Apple ID
token and Supabase verifies it; nothing is stored on the phone.

1. **Authentication → Sign In / Providers → Apple**: enable it and fill only
   **Client IDs** with `com.pacetasks.app,host.exp.Exponent`. The first is the
   app, the second is Expo Go (for testing; remove it before the App Store
   release). The secret key field stays empty: it is only for sign-in on the web.
2. **Authentication → Sign In / Providers → User Signups**: turn on **Allow
   manual linking**. It lets the Apple ID attach to the anonymous user the phone
   already has, which is what keeps the tasks made before signing up.

It works in Expo Go without an Apple Developer Program membership. A real build
needs the membership, with the **Sign in with Apple** capability on the app ID
(`app.json` already asks for it).

## Brain Dump backend

Brain Dump turns messy text ("domani chiamare il veterinario, finish the
presentation before Friday, belki spora giderim") into task proposals. Whatever
reads the text only *proposes*: the result is schema-validated, normalized with
PaceTasks' own rules (dates from the phone's today, durations from your
history), and tasks are created only through the `create_task` database function.

```
app → POST /functions/v1/brain-dump
  → quota → AIProvider.parseBrainDump → validation (1 retry)
  → normalizeBrainDump → review policy → brain_dump_sessions (proposal)
  → nothing to review and auto-create on → commit_brain_dump → create_task
```

**Deploy in free mode (no AI key):**

```bash
npx supabase secrets set AI_PROVIDER=rules
npx supabase functions deploy brain-dump
```

`AI_PROVIDER=rules` runs PaceTasks' own rule-based parser: no model, no cost,
and nothing leaves Supabase. It reads simple lists in English, Italian and
Turkish. It cannot judge meaning, so rambling text and dates like "the 5th" are
where a real model does better.

**Use an AI model instead:**

```bash
npx supabase secrets set AI_PROVIDER=anthropic AI_MODEL_BRAIN_DUMP=<model> ANTHROPIC_API_KEY=<key>
npx supabase secrets set BRAIN_DUMP_DAILY_LIMIT=30    # optional, default 30 per user per day
```

Switching between free mode, a vendor or a model is only a `secrets set`: no
code change or redeploy. API keys live only in Supabase secrets, never in the
app. Update the [privacy policy](#privacy-policy-and-support-page) *before*
moving off `rules`, because it says the text is not sent to an AI company.

**Compare models** with the evaluation set (30 English, Italian, Turkish and
mixed cases). Needs [Deno 2](https://deno.com) and an API key:

```bash
cd supabase/functions
deno task eval --provider rules
ANTHROPIC_API_KEY=... deno task eval --provider anthropic --model <model> --price-in <$/M in> --price-out <$/M out>
OPENAI_API_KEY=...    deno task eval --provider openai    --model <model> --price-in <$/M in> --price-out <$/M out>
```

**API.** Request: `text` (up to 2000 characters), `timeZone` (the phone's IANA
zone), optional `locale`, `channel` (`app` | `siri` | `shortcut`), `mode`
(`propose` | `auto`). Response: `sessionId`, `status`, `needsReview`,
`reviewReasons`, `candidates`, `unparsedFragments`, `createdTasks`. Errors are
`{ error: { code, message, retryable } }`.

**Privacy.** Raw Brain Dump text is erased after 30 days by a nightly `pg_cron`
job, and function logs never contain the text.

## Tests

```bash
npm test            # Jest: domain logic, reducers, copy, stats (pinned to Europe/Rome time)
npm run typecheck   # TypeScript
npm run db:test     # pgTAP database tests; needs Docker and `npx supabase start`
cd supabase/functions && deno task test    # Edge Function and AI layer tests (needs Deno 2)
cd supabase/functions && deno task check   # type-check the Edge Function
npm run e2e         # simulated journey through the web demo, filmed
npm run verify      # typecheck + Jest + the simulated journey, in one go
```

### Simulated journey

`npm run e2e` exports the [web demo](#web-demo), opens it in a headless browser
at iPhone size and plays one day as a person would: finish a task, add one,
"Decide for me", a Brain Dump in three languages, Pace, Settings and dark mode.
The clock is fixed to a Monday morning in Europe/Rome, so every run sees the
same day. It writes a film (`e2e/output/today-journey.webm`) and a screenshot
per step (`e2e/output/shots/`), and fails on a broken step or a console error.

First run on a new machine: `npx playwright install chromium`.

It runs against the demo backend, in a browser. What only a real iPhone has
(notifications, haptics, the keyboard, safe areas) is still checked by hand.

GitHub runs `typecheck`, `npm test` and the journey on every pull request and
on `main` (`.github/workflows/verify.yml`); the film and screenshots are
attached to the run as the `simulated-journey` artifact.

## Web demo

```bash
npm run web:demo
```

Runs the app in the browser with no Supabase project: `src/lib/demo/` replaces
the Supabase client with in-memory tables seeded with six weeks of history.
Brain Dump runs the real service with the rule-based parser. Data resets on
reload. To export a static build:

```bash
EXPO_PUBLIC_DEMO_MODE=1 npx expo export --platform web
```

## Build for TestFlight and the App Store

Needs the Apple Developer Program membership. A build can run on Expo's servers
(EAS, below) or, when the free EAS quota for the month is used up, on a
GitHub-hosted Mac ([TestFlight from GitHub](#testflight-from-github)). The
GitHub path does not use an Expo account.

### One-time setup

The npm build scripts run EAS through `npx`, so no global install is needed.
For the one-off commands below, either install it (`npm install -g eas-cli`)
or prefix each with `npx eas-cli@latest` instead of `eas`.

```bash
eas login
eas init                       # links this folder to an Expo project (writes the project id)
# The app's Supabase address and publishable key, for builds made on EAS (.env is not uploaded):
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value https://<your-project-ref>.supabase.co --visibility plaintext
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value sb_publishable_... --visibility plaintext
```

`app.config.js` stops an EAS build at its first step when either value is
missing (or when demo mode is set), so a broken build never reaches a phone.

### Put the app on your iPhone (TestFlight)

```bash
npm run ios:testflight         # builds and uploads; Team (Expo) gets it on its own
```

The command builds with the `testflight` profile and uploads to App Store Connect, where the internal
**Team (Expo)** group gets every build on its own. The external **testers** group still needs each build
added: App Store Connect → TestFlight → the build → **Group +** → testers → **Submit for Review**
(Apple usually clears it within minutes). EAS can do this step itself only on a paid plan, or on the free
plan once an App Store Connect API key is connected in the Expo project settings.

TestFlight builds use the `testflight` profile, which sets `EXPO_PUBLIC_TESTER_BUILD=1`: every Pro
feature is unlocked for you and your testers, with no purchase. The build for the App Store comes from
`npm run ios:release` (the `production` profile), where Pro is sold as usual. Don't send a TestFlight
build to App Review.

The first run asks you to sign in with your Apple ID and lets EAS create the
certificate, the profile and the App Store Connect app for `com.pacetasks.app`.
About 15–30 minutes later the build appears in **App Store Connect → TestFlight**.
Add yourself under **Internal Testing**, install the **TestFlight** app on the
phone and accept the invite. Internal builds need no review.

### Send it to friends

1. Publish the privacy policy first (next section): Apple asks for its link.
2. App Store Connect → TestFlight → **External Testing** → create a group, add
   the build, and fill in the test info (what to test, feedback email).
3. The first build goes through a short Beta App Review (usually under a day).
4. Add each new build to the group, as above, so it reaches the group's testers.
5. Turn on **Public Link** for the group and send the link. Friends install
   TestFlight, open the link, and get every new build automatically.

Each build expires after 90 days; `npm run ios:testflight` again replaces it.

### TestFlight from GitHub

Two workflows. Use the macOS one when the free EAS quota is used up: it does not
call EAS, so it spends no cloud build and needs no `EXPO_TOKEN`.

#### GitHub-hosted Mac (no EAS quota)

`.github/workflows/testflight-macos.yml` runs on a GitHub macOS runner. It
generates the Xcode project with `expo prebuild`, archives with `xcodebuild`,
and uploads to TestFlight. Signing overrides are an xcconfig
(`scripts/signingXcconfig.js`), passed with `-xcconfig`. A setting on the
`xcodebuild` command line is split on the first `=`, which turns an sdk
condition into a nonsense profile name. Apple then signs the app and the
DeskFocus widget (`-allowProvisioningUpdates` and an App Store Connect API key).

Once the workflow is on `main`, start it by hand: **Actions → TestFlight (macOS runner) → Run workflow**,
and leave the branch on `main`. **Upload to TestFlight** stays on. The run
stops and names each missing secret. Turn that input off only to archive
without signing.

Add the secrets under **Settings → Secrets and variables → Actions**. The four
Apple ones are the same names used for the other apps. Create the key in
App Store Connect → **Users and Access → Integrations → App Store Connect API**,
with **Admin** access, and download the `.p8` once (Apple will not show it again).

| Secret | What to paste |
| --- | --- |
| `APP_STORE_CONNECT_KEY_ID` | The key's Key ID |
| `APP_STORE_CONNECT_ISSUER_ID` | The issuer ID shown above the keys |
| `APP_STORE_CONNECT_PRIVATE_KEY` | The whole `.p8` file, including the BEGIN and END lines |
| `APPLE_TEAM_ID` | The 10-character team id. This app's team, also in `app.json`, is `835R3WR9AL` |
| `EXPO_PUBLIC_SUPABASE_URL` | The same address as in `.env` and the EAS production environment |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | The publishable key, never the service-role key |

`EXPO_PUBLIC_REVENUECAT_IOS_KEY` is optional. The workflow sets
`EXPO_PUBLIC_TESTER_BUILD=1`, the same switch as the EAS `testflight` profile,
so Pro is unlocked for testers either way. Set the key as well when a tester
should be able to make a sandbox purchase.

The build number is one higher than the newest build of this `version` already
in App Store Connect (`scripts/iosBuildNumber.js`). EAS keeps a separate counter.
After a build from this workflow, the next EAS build of the same version can be
rejected until you set that counter forward:

```bash
eas build:version:set --platform ios
```

Or raise `version` in `app.json`. Don't run both workflows at the same time for
the same version: each chooses its number before the upload, and they can pick
the same one.

The same run compiles DeskFocus for Mac, unsigned. That check does not block
the upload.

Apple still processes the binary for a few minutes after the upload succeeds.
It then shows in **App Store Connect → TestFlight**. Add it to a testers group
the same way as an EAS build. This upload does not send the app to App Review.
It always unlocks Pro for testers, so a build for the store still comes from
`npm run ios:release`.

The DeskFocus widget is generated as an iPhone and iPad extension.
`plugins/withIphoneOnlyTargets.js` narrows it to iPhone during prebuild, for
this workflow and for EAS, because App Store Connect rejects an iPad extension
inside an iPhone-only app.

The first upload can fail while Apple creates signing for the two bundle ids
`com.pacetasks.app` and `com.pacetasks.app.deskfocus` (the widget), the App
Group `group.com.pacetasks.app`, Sign in with Apple, and Push Notifications.
A team that already built with EAS usually has these. If the export says the
team has too many distribution certificates, revoke an unused one in the
developer account and run the workflow again. The log artifact
`testflight-macos-logs` has the Xcode output.

#### EAS cloud (uses the monthly quota)

`.github/workflows/testflight.yml` runs the type check, the tests and
`expo-doctor` on Linux, then queues `eas build --profile testflight --auto-submit`.

- **Once:** create an access token at expo.dev (Account settings → Access tokens)
  and save it as the repository secret `EXPO_TOKEN`.
- **Each build:** **Actions → TestFlight → Run workflow**. A push to the branch
  `release/testflight` also starts it.

`eas build --local` on your own Mac still asks Expo for the stored certificate
and the remote build number, so it needs `EXPO_TOKEN` and does not avoid an
Expo account. The workflow above is the path that does not.

### Accounts for testers

The app works without an account (every phone gets an anonymous session). For
friends to create one, Supabase needs a custom SMTP server: the built-in email
sender only delivers to members of the Supabase team. Set it in Supabase →
**Authentication → Emails → SMTP Settings**, then name the service in
`docs/privacy.html`.

### Notes

- `npm run ios:preview` builds the `preview` profile instead: it installs
  straight from a link, but only on phones registered with
  `eas device:create`. Repeat the two `eas env:create` lines with
  `--environment preview` to use it.
- The version shown in the store is `version` in `app.json`; raise it for each
  release (1.0.0 → 1.0.1 → 1.1.0). EAS build numbers go up on their own. The
  GitHub macOS workflow takes the next number from App Store Connect instead
  (see [TestFlight from GitHub](#testflight-from-github)). The new version
  prompt compares this version, so a release that keeps the same one is never
  offered to people.
- The app is iPhone-only for now (`supportsTablet: false`): no iPad layout has
  been designed, and Apple does not let iPad support be removed once shipped.
- The icon and splash images live in `assets/`. They are drawn by
  `design/icon/build_icon_svgs.py` and rendered by
  `design/icon/render_icon_pngs.py` (needs Python with Playwright).

### PaceTasks Pro

One Pro, bought on iPhone, unlocks PaceTasks and DeskFocus for Mac. On iPhone it covers Brain Dump, the
Pace tab beyond today and Siri. Purchases go through RevenueCat with StoreKit. The
RevenueCat app user ID is the PaceTasks (Supabase) user ID, so the Mac sees the same Pro once it signs in
to that account.

One-time setup:

1. App Store Connect › **Business**: accept the Paid Apps agreement, with bank and tax details.
2. App Store Connect › PaceTasks › **Subscriptions**: create a group **PaceTasks Pro** with `pro_monthly`
   (€2.99) and `pro_yearly` (€19.99, introductory offer: 1 week free). Then **In-App Purchases**: a
   non-consumable `pro_lifetime` (€39.99, or the founding price).
3. RevenueCat: a project with the PaceTasks iOS app (paste an App Store Connect in-app purchase key),
   the entitlement `pro` attached to all three products, and a **current** offering with the three
   packages.
4. Add the public iOS key: `.env` for local builds, and on EAS
   `eas env:create --environment production --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value appl_... --visibility plaintext`.

`react-native-purchases` is pinned to 10.12.1: later versions need native libraries that CocoaPods
no longer receives, so `pod install` (and EAS) can't find them. Before upgrading, check with
`pod trunk info PurchasesHybridCommon` that the version its podspec asks for exists.

#### The server's copy (for Siri)

The app can't be trusted to say who is Pro, so the server keeps its own copy in `pro_entitlements`,
read by `is_pro()`. RevenueCat stays the source: `pro-sync` (called by the app whenever the store's
answer changes) and `revenuecat-webhook` (renewals, cancellations, refunds, transfers, billing grace
periods) always re-read the user from RevenueCat's API with the secret key.

1. `npx supabase db push`, then
   `npx supabase functions deploy siri pro-sync revenuecat-webhook`.
2. `npx supabase secrets set REVENUECAT_SECRET_API_KEY=sk_... REVENUECAT_WEBHOOK_AUTH=<a long random string>`.
3. RevenueCat › Integrations › **Webhooks**: URL
   `https://<project-ref>.supabase.co/functions/v1/revenuecat-webhook`, Authorization header = the same
   `REVENUECAT_WEBHOOK_AUTH` value.
4. At launch: `npx supabase secrets set SIRI_REQUIRES_PRO=1`. Until then Siri works for everyone, like
   TestFlight's unlocked Pro; once it is on, testers need a sandbox purchase to use Siri.

Without the key (web demo, Android, a local build without it) nobody can buy, and Pro is unlocked for
everyone. So set it before any App Store release. Sandbox tests: buy, then restore on a fresh install,
cancel the trial, lifetime shows "You're Pro", and offline keeps Pro (the last status is kept a few days
past renewal).

### Store listing and screenshots

- `store.config.json` holds the App Store listing in English, Italian and
  Turkish: name, subtitle, promo text, description, keywords and the support
  and privacy links. `eas metadata:push` uploads it to App Store Connect.
  `storeListing.test.ts` keeps every field within Apple's character limits.
- `design/store/screenshots/<locale>/` holds five 1320x2868 screenshots per
  language (iPhone 6.9", the only size App Store Connect requires). They are
  built from the web demo by `design/store/build_store_screenshots.py`; its
  header has the three commands. Rebuild them when a screen changes.
- The interface is English-only in v1, so the Italian and Turkish listings say
  so and keep the feature names in English.

## Website, privacy policy, terms and support page

`docs/` is the public website for PaceTasks and DeskFocus (`mac/`), the Mac app
and widget sold together with it, at **https://pacetasks.bilgalog.dev/**. The
app and the App Store listing link to its pages, served for free by GitHub
Pages. Plain HTML, CSS and JavaScript, no build step.

The site has the dark look of the original DeskFocus website. A pill menu at the
top switches between two tabs: PaceTasks (`index.html`, green and yellow) and
DeskFocus (`deskfocus.html`, blue, violet and pink). Each colour set lives in
`site.css` under `[data-product="pacetasks"]` and `[data-product="deskfocus"]`;
a section takes the other product's colours by carrying that attribute.

| File | Purpose |
| --- | --- |
| `index.html` | PaceTasks tab: hero with the phone and a working DeskFocus widget, statement band, features, both apps, privacy, FAQ |
| `deskfocus.html` | DeskFocus tab: Mac desktop with the working widget, lists, timer, app hiding, steps, FAQ, download |
| `support.html` | Help and support, one part per app |
| `privacy.html` | Privacy policy for both apps |
| `terms.html` | Terms of use and the 14-day refund policy for App Store and Paddle purchases |
| `CNAME` | The custom domain, `pacetasks.bilgalog.dev`, which GitHub Pages reads from here |
| `site.css` | Shared look: tokens per product, components, sections, policy pages |
| `site.js` | Footer year, the Mac menu bar clock, and the PaceTasks web demo inside the hero phone on wide screens |
| `widget.js` | The DeskFocus widget preview: tasks, focus timer, apps hidden during focus |
| `effects.js` | Scroll reveals, words lighting up, the statement band, the marquee and the bottom section bar |
| `screens/` | Screenshots of the web demo |
| `fonts/` | Plus Jakarta Sans, served from the site itself (SIL Open Font License) |
| `og-image.png`, `og-deskfocus.png` | Link previews of each tab, rendered from the heroes by `node design/site/build_og_image.mjs` |
| `icon.png`, `deskfocus-icon.svg` | Both app icons |
| `lang.js` | Opens the site in the visitor's language and remembers the choice made with the language link |
| `it/`, `i18n/it.json` | The Italian site, built from the English pages and the Italian of every text |

The English pages are the source of the Italian ones: after changing any text,
add its Italian to `docs/i18n/it.json` and run `python3 scripts/build_site_it.py`.
CI runs it with `--check` and fails when a text has no Italian, when `it.json`
holds a text no page uses, or when `docs/it/` is out of date.

1. The pages name Bilge Ozcanbaz as the developer and `pacetasks@bilgalog.dev`
   as the contact address (forwarded by Cloudflare Email Routing), in the policy
   texts and every footer; update all five pages if either changes.
2. On GitHub: **Settings → Pages → Deploy from a branch**, branch `main`,
   folder `/docs`.
3. Custom domain: Cloudflare has a DNS-only (grey cloud) CNAME `pacetasks` →
   `bilgaaaaa.github.io`, and `docs/CNAME` names the domain. Once GitHub has
   issued the certificate, tick **Settings → Pages → Enforce HTTPS**. The old
   address, `https://bilgaaaaa.github.io/pacetasks/`, redirects to the new one,
   so the app's links (`src/lib/links.ts`) keep working.
4. "Try PaceTasks in your browser" opens the web demo that
   `bilgaaaaa/PaceTasksWebsite` builds and publishes; keep that site running or
   change the demo links in every page (search for `PaceTasksWebsite/demo`).
5. "Download DeskFocus for Mac" still points to the releases of the old
   `bilgaaaaa/deskfocus` repository. Once `mac/Scripts/release.sh --publish` has
   published the first `mac-v` release here, switch every download link (search
   for `deskfocus/releases`) to `https://github.com/bilgaaaaa/pacetasks/releases/latest`.
6. Preview locally with `python3 -m http.server 4173` inside `docs/`, then open
   http://localhost:4173.

When what either app stores changes (a new table, an AI provider, analytics, a
payment provider), update `docs/privacy.html` in the same pull request, and
change its effective date. When PaceTasks is live, replace "Coming soon to
iPhone" in `index.html` with the App Store link. When the Pro prices change, update
the pricing section and the "What does Pro cost?" answer in `index.html` together.
Once DeskFocus shows PaceTasks tasks, remove the "coming soon" wording from
`index.html` and `deskfocus.html` (search for "coming soon").

## Project structure

```
App.tsx                    Root: theme provider, session, the three tabs
app.json, eas.json         Expo config and EAS build profiles
app.config.js              stops an EAS build that has no Supabase settings; applies IOS_BUILD_NUMBER for the GitHub archive
scripts/                   TestFlight build number (App Store Connect) and the store push entitlement
store.config.json          App Store listing (EN, IT, TR) for `eas metadata:push`
assets/                    App icon, splash images, notification icon, favicon
design/icon/               Scripts and SVG sources for the icon set
design/store/              App Store screenshots and the script that builds them
design/site/               Script that renders the website's link preview
docs/                      Website for PaceTasks and DeskFocus (landing, privacy, terms, support) at pacetasks.bilgalog.dev
mac/                       DeskFocus for Mac (Swift, XcodeGen): menu bar app, desktop widget, Sparkle updates; see mac/README.md
src/screens/               TaskListScreen (Today), StatsScreen (Pace), SettingsScreen
src/components/            Presentational pieces: sheets, cards, rows, buttons
src/hooks/                 One hook per feature; all data access for a screen goes through these
src/lib/                   Supabase client and API files, pure logic, UI copy, theme
src/lib/demo/              In-memory backend for the web demo
e2e/                       Simulated journey: `harness.mjs` (browser, film, steps) and the journeys
supabase/migrations/       Database schema, security policies and functions
supabase/templates/        The sign-up and sign-in emails, pasted into the Supabase dashboard
supabase/tests/database/   pgTAP tests for the database
supabase/functions/_shared/domain/   Pure TypeScript shared by the app and Edge Functions (`@domain/...`)
supabase/functions/_shared/server/   Deno-only server code: AI layer, Brain Dump, Siri and Pro services
supabase/functions/brain-dump/       The Brain Dump Edge Function
supabase/functions/siri/             What Siri calls: add, what's next, today
supabase/functions/pro-sync/         Refreshes the caller's Pro state from RevenueCat
supabase/functions/revenuecat-webhook/  RevenueCat's subscription events
supabase/functions/_eval/            AI evaluation set and runner (never deployed)
```

How the code is organised:

- **Screens stay dumb.** Fetching and saving live in `src/hooks/` and the
  `src/lib/*Api.ts` files, which are the only callers of Supabase.
- **Rules are pure and tested.** What Today shows, the ranking behind "Pick my
  next task", rollover and Weekly Reset live in `@domain/`. Each sheet's steps
  live in a pure reducer (`src/lib/*State.ts`).
- **Wording is separate.** User-facing text lives in `src/lib/*Copy.ts`, so it
  can be translated without touching logic.
- **One creation path.** Tasks are created only through the `create_task`
  database function, which Brain Dump shares and Siri will too.
- **Colours come from the theme.** `src/lib/theme.ts` holds every colour theme
  in light and dark; components read it through `useTheme()` and `makeStyles()`
  and never hardcode a colour.
- **Schema changes** go in a new file under `supabase/migrations/`, with the
  matching types in `supabase/functions/_shared/domain/task.ts`. A new table
  with user data must reference `auth.users (id) on delete cascade`, so
  deleting an account removes it.

The full conventions are in `.cursor/rules/pacetasks.mdc`.

## Working together

- `main` is the version that gets built and released.
- `ui-design-w/Meltem` is the long-lived design branch. Design work happens
  there and reaches `main` through a pull request; the branch stays after each
  merge. Pull `main` into it before starting new work, so it never falls behind.
- Other changes use a short-lived branch (`feature/...`, `fix/...`) that is
  deleted once its pull request is merged.
- Before opening a pull request, run `npm test` and `npm run typecheck`.

## Troubleshooting

- **"Project is incompatible with this version of Expo Go"** — Expo Go updates
  itself to the newest Expo SDK. Bump `"expo"` in `package.json` to the new SDK,
  delete `node_modules` and `package-lock.json`, run `npm install`, then
  `npx expo install --fix`.
- **"[runtime not ready]" or syntax errors on load** — usually a stale cache.
  Run `npm install && npx expo start -c`.
- **"Invalid supabaseUrl", or `.env` values not picked up** — env vars are read
  only when the dev server starts. Stop it and run `npx expo start -c` again.
- **"Could not find the function public.create_task"** (or `delete_account`),
  or a missing column such as `due_date` — the database is behind the app. Run
  `npx supabase db push`.
- **Brain Dump fails on the phone** — the Edge Function is not deployed or has
  no provider set. See [Brain Dump backend](#brain-dump-backend).
- **No sign-in code arrives** — check the email templates and SMTP settings in
  [Accounts](#accounts-sign-up-by-email-code).
- **Tasks added elsewhere don't appear live** — check that Realtime is enabled
  for the `tasks` table (Dashboard → Database → Publications →
  `supabase_realtime`).
- **EAS build fails at "Read app config" with "Missing EXPO_PUBLIC_SUPABASE_…"**
  — the EAS environment for that profile has no Supabase values. Run the two
  `eas env:create` lines from [Build for TestFlight](#build-for-testflight-and-the-app-store)
  with that profile's `--environment`.
- **The GitHub macOS workflow stops and names a secret** — **Upload to
  TestFlight** was left on, and that secret is not set. The error lists it
  (`APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`,
  `APP_STORE_CONNECT_PRIVATE_KEY`, `APPLE_TEAM_ID`, or a Supabase value). Turn
  the input off to archive without the Apple secrets.
- **The upload fails on a profile, an App Group, or "maximum number of certificates"**
  — see [GitHub-hosted Mac](#github-hosted-mac-no-eas-quota). The widget's bundle
  id is `com.pacetasks.app.deskfocus`.
- **An EAS build is rejected because its build number is not higher** — a GitHub
  macOS upload got there first. Run `eas build:version:set --platform ios` and
  set the counter to that build number, or raise `version` in `app.json`.
- **The privacy or support link opens "not found"** — GitHub Pages is not
  enabled yet. See [Privacy policy and support page](#privacy-policy-and-support-page).
