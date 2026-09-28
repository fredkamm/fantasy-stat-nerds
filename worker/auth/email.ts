import { MAGIC_LINK_TTL_MINUTES } from "../../shared/api/account";

const SUBJECT = "Your Fantasy Stat Nerds sign-in link";

export type SignInEmail = {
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

export async function deliverSignInEmail(input: {
  isDevelopment: boolean;
  resendApiKey: string | null;
  emailFrom: string;
  to: string;
  link: string;
  fetchImpl?: typeof fetch;
}): Promise<{ ok: true; devLink?: string } | { ok: false }> {
  if (input.isDevelopment) {
    console.log(input.link);
    return { ok: true, devLink: input.link };
  }
  if (!input.resendApiKey) return { ok: false };

  const message = composeSignInEmail(input.link);
  const send = input.fetchImpl ?? fetch;
  try {
    const response = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: input.emailFrom,
        to: [input.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });
    return response.ok ? { ok: true } : { ok: false };
  } catch {
    return { ok: false };
  }
}
