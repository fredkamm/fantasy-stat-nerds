import { useState, type FormEvent } from "react";
import { Button } from "../ui/Button";
import { TextInput } from "../ui/TextInput";
import { validateEmail } from "../../../shared/validation/email";
import { useSignInLinkSender } from "../../lib/auth/useSignInLinkSender";
import { writeSignInEmail } from "../../lib/auth/signInEmail";
import { RateLimitNotice } from "./RateLimitNotice";

const fieldClass =
  "min-h-11.5 focus:border-(--accent) focus:ring-3 focus:ring-(--accent-soft)";

export function EmailLinkForm({
  ctaLabel,
  initialEmail,
  onSent,
  finePrint,
}: {
  ctaLabel: string;
  initialEmail: string;
  onSent: (email: string) => void;
  finePrint?: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const sender = useSignInLinkSender();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = validateEmail(email);
    if (!parsed.ok) {
      setFieldError(parsed.message);
      return;
    }
    setFieldError(undefined);
    const result = await sender.send(parsed.email);
    if (result !== "sent") return;
    writeSignInEmail(parsed.email);
    onSent(parsed.email);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <TextInput
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldError ?? sender.error ?? undefined}
        className={fieldClass}
      />
      {sender.limited ? <RateLimitNotice /> : null}
      <Button
        type="submit"
        className="min-h-11.5 w-full font-extrabold"
        disabled={sender.pending || sender.limited}
        aria-busy={sender.pending || undefined}
      >
        {ctaLabel}
      </Button>
      {finePrint ? (
        <p className="text-center text-xs text-(--text-secondary)">{finePrint}</p>
      ) : null}
    </form>
  );
}
