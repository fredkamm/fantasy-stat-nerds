import { MAGIC_LINK_TTL_MINUTES } from "../../shared/api/account";

type SignInEmail = {
  subject: string;
  text: string;
  html: string;
};

export function composeSignInEmail(code: string): SignInEmail {
  const expiry = `Enter this code on the sign-in screen. It expires in ${MAGIC_LINK_TTL_MINUTES} minutes.`;
  const ignore = "If you didn't ask for this, ignore this email.";
  const text = [
    "You asked to sign in to Fantasy Stat Nerds.",
    code,
    "",
    expiry,
    ignore,
  ].join("\n");
  const html = [
    "<p>You asked to sign in to Fantasy Stat Nerds.</p>",
    `<p style="font-size:32px;font-weight:700;letter-spacing:0.3em">${code}</p>`,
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
  code: string;
}): Promise<{ ok: true; devCode?: string } | { ok: false }> {
  if (input.isDevelopment) {
    console.log(input.code);
    return { ok: true, devCode: input.code };
  }
  if (!input.env.EMAIL) return { ok: false };

  const message = composeSignInEmail(input.code);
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
