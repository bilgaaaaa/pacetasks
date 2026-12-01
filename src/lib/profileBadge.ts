// What the round profile button shows when there is no photo: the initials of
// the account's first and last name. Pure, so the header never guesses.

// "BÖ" from "Bilge" and "Özcan"; null without a name, so the button can fall back to a plain circle.
export function profileInitials(firstName: string | null | undefined, lastName: string | null | undefined): string | null {
  const letters = [firstName, lastName]
    .map((name) => (name ?? "").trim())
    .filter((name) => name.length > 0)
    .map((name) => [...name][0].toLocaleUpperCase());
  return letters.length > 0 ? letters.join("") : null;
}
