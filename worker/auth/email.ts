import { MAGIC_LINK_TTL_MINUTES } from "../../shared/api/account";

const SUBJECT = "Your Fantasy Stat Nerds sign-in link";

type SignInEmail = {
  subject: string;
  text: string;
  html: string;
};

export function composeSignInEmail(link: string): SignInEmail {
  const text = [
    "Use this link to sign in to Fantasy Stat Nerds:",
    link,
    "",
    `This link works once and expires in ${MAGIC_LINK_TTL_MINUTES} minutes.`,
    "If you didn't ask for this, ignore this email.",
  ].join("\n");
  const html = `<p>Use this link to sign in to Fantasy Stat Nerds.</p><p><a href="${link}">Sign in to Fantasy Stat Nerds</a></p><p>This link works once and expires in ${MAGIC_LINK_TTL_MINUTES} minutes.</p><p>If you didn't ask for this, ignore this email.</p>`;
  return { subject: SUBJECT, text, html };
}

function parseFrom(raw: string): EmailAddress {
  const match = raw.match(/^(.*?)\s*<([^>]+)>\s*$/);
  if (!match) return { email: raw.trim(), name: "Fantasy Stat Nerds" };
  const name = match[1].trim() || "Fantasy Stat Nerds";
  return { email: match[2].trim(), name };
}

export async function deliverSignInEmail(input: {
  env: Env;
  isDevelopment: boolean;
  emailFrom: string;
  to: string;
  link: string;
}): Promise<{ ok: true; devLink?: string } | { ok: false }> {
  if (input.isDevelopment) {
    console.log(input.link);
    return { ok: true, devLink: input.link };
  }
  if (!input.env.EMAIL) return { ok: false };

  const message = composeSignInEmail(input.link);
  try {
    await input.env.EMAIL.send({
      to: input.to,
      from: parseFrom(input.emailFrom),
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
