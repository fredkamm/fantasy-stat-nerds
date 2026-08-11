const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{1,40}$/;

export type UsernameValidation =
  | { ok: true; username: string }
  | { ok: false; message: string };

/** Client + Worker shared validation for Sleeper username entry. */
export function validateSleeperUsername(raw: string): UsernameValidation {
  const username = raw.trim();
  if (!username) {
    return { ok: false, message: "Enter a Sleeper username." };
  }
  if (username.length > 40) {
    return { ok: false, message: "Username must be 40 characters or fewer." };
  }
  if (!USERNAME_PATTERN.test(username)) {
    return {
      ok: false,
      message: "Use letters, numbers, underscores, or hyphens only.",
    };
  }
  return { ok: true, username };
}
