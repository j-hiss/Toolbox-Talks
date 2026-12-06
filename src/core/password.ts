// Password sign-in (added 2026-12-06, alongside the emailed code). Pure module: the rules a new password must meet,
// in plain words. The server enforces its own minimum too (Supabase Auth: minimum_password_length = 10).
//
// Kept simple on purpose: long beats clever. No forced symbols or digits; a 10-character minimum, not the email,
// not one repeated character, and under 72 characters (the hashing limit, past which extra characters are ignored).
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72;

/** What's wrong with a new password, or null when it's fine. */
export function passwordProblem(pw: string, confirm: string, email?: string | null): string | null {
  if (pw.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters. A short phrase works well.`;
  if (new TextEncoder().encode(pw).length > PASSWORD_MAX) return `Keep it under ${PASSWORD_MAX} characters.`;
  if (/^(.)\1+$/.test(pw)) return "Use more than one character repeated.";
  if (email && pw.trim().toLowerCase() === email.trim().toLowerCase()) return "Don't use your email as your password.";
  if (pw !== confirm) return "The two passwords don't match.";
  return null;
}

/** The sign-in error a person sees for a failed password sign-in. Never says which part was wrong. */
export const PASSWORD_SIGNIN_FAILED = "That email and password don't match. No password yet, or forgot it? Sign in with an email code, then set one.";
