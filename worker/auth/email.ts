import { MAGIC_LINK_TTL_MINUTES } from "../../shared/api/account";

type SignInEmail = {
  subject: string;
  text: string;
  html: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function composeSignInEmail(link: string, code: string): SignInEmail {
  const expiry = `This link works once and expires in ${MAGIC_LINK_TTL_MINUTES} minutes.`;
  const ignore = "If you didn't ask for this, ignore this email.";
  const text = [
    "You asked to sign in to Fantasy Stat Nerds.",
    code,
    "",
    "Or tap this link to sign in in your browser:",
    link,
    "",
    expiry,
    ignore,
  ].join("\n");
  const safeLink = escapeHtml(link);
  const html = [
    "<p>You asked to sign in to Fantasy Stat Nerds.</p>",
    `<p style="font-size:32px;font-weight:700;letter-spacing:0.3em">${code}</p>`,
    `<p>Or tap this link to sign in in your browser:</p><p><a href="${safeLink}">${safeLink}</a></p>`,
    `<p>${expiry}</p>`,
    `<p>${ignore}</p>`,
  ].join("");
  return {
    subject: `${code} is your Fantasy Stat Nerds sign-in code`,
    text,
    html,
  };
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
  code: string;
}): Promise<{ ok: true; devLink?: string; devCode?: string } | { ok: false }> {
  if (input.isDevelopment) {
    console.log(input.link);
    console.log(input.code);
    return { ok: true, devLink: input.link, devCode: input.code };
  }
  if (!input.env.EMAIL) return { ok: false };

  const message = composeSignInEmail(input.link, input.code);
  try {
    await input.env.EMAIL.send({
      to: input.to,
      from: parseFrom(input.emailFrom),
      replyTo: "support@fantasystatnerds.com",
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
