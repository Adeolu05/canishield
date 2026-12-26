// The app version a tester says they used ("0.53.4, Android"). It is typed by
// the tester and shown on a public receipt, so it is kept short and to a small
// set of characters: no slashes or colons, so it can't carry a link. Pure, so
// the web form, the maintainer command and the tests share one rule.

export const APP_VERSION_MAX = 60;

/** Letters, digits, space and . , ( ) _ + - only; starts with a letter or digit. */
const APP_VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9 .,()_+-]{0,59}$/;

/** The same rule for the database's CHECK constraint (a POSIX regular expression). */
export const APP_VERSION_SQL_PATTERN = "^[A-Za-z0-9][A-Za-z0-9 .,()_+-]{0,59}$";

/**
 * The same rule for an <input pattern>. Browsers compile that attribute in a
 * stricter mode where ( ) and - must be escaped inside a character class.
 * Spaces around the value are let through here, because the server trims them:
 * a stray leading space shouldn't block the form.
 */
export const APP_VERSION_HTML_PATTERN = "\\s*[A-Za-z0-9][A-Za-z0-9 .,\\(\\)_+\\-]{0,59}\\s*";

export type AppVersionResult = { ok: true; value: string | null } | { ok: false; error: string };

/** Trims, joins runs of spaces, and checks the rule. Empty input is fine and means "not given". */
export function checkAppVersion(input: unknown): AppVersionResult {
  if (input == null) return { ok: true, value: null };
  if (typeof input !== "string") return { ok: false, error: "The app version must be text." };
  const value = input.replace(/\s+/g, " ").trim();
  if (!value) return { ok: true, value: null };
  if (value.length > APP_VERSION_MAX) return { ok: false, error: `Keep the app version to ${APP_VERSION_MAX} characters.` };
  if (!APP_VERSION_RE.test(value)) {
    return { ok: false, error: "Use letters, numbers, spaces and . , ( ) _ + - only, for example: 0.53.4, Android" };
  }
  return { ok: true, value };
}

/** The cleaned version, or null when it is empty or breaks the rule. For an optional form field. */
export function parseAppVersion(input: unknown): string | null {
  const r = checkAppVersion(input);
  return r.ok ? r.value : null;
}
