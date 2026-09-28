export type EmailValidation =
  { ok: true; email: string } | { ok: false; message: string };

const INVALID = "Enter a valid email address.";

/** Trim, lowercase, and reject addresses that cannot be a mailbox. */
export function validateEmail(raw: string): EmailValidation {
  const email = raw.trim().toLowerCase();
  const at = email.indexOf("@");
  const domain = at >= 0 ? email.slice(at + 1) : "";
  if (
    !email ||
    email.length > 254 ||
    at <= 0 ||
    at !== email.lastIndexOf("@") ||
    !domain.includes(".") ||
    domain.startsWith(".") ||
    domain.endsWith(".")
  ) {
    return { ok: false, message: INVALID };
  }
  return { ok: true, email };
}
