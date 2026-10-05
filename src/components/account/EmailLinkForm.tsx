import { useRef, useState, type FormEvent } from "react";
import { Button } from "../ui/Button";
import { TextInput } from "../ui/TextInput";
import { validateEmail } from "../../../shared/validation/email";
import { useSignInLinkSender } from "../../lib/auth/useSignInLinkSender";
import { writeSignInEmail } from "../../lib/auth/signInEmail";
import { RateLimitNotice } from "./RateLimitNotice";
import { TurnstileWidget, type TurnstileWidgetHandle } from "./TurnstileWidget";

const fieldClass =
  "min-h-11.5 focus:border-(--accent) focus:ring-3 focus:ring-(--accent-soft)";

export function EmailLinkForm({
  ctaLabel,
  initialEmail,
  onSent,
}: {
  ctaLabel: string;
  initialEmail: string;
  onSent: (email: string) => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileWidgetHandle>(null);
  const sender = useSignInLinkSender();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = validateEmail(email);
    if (!parsed.ok) {
      setFieldError(parsed.message);
      return;
    }
    if (!turnstileToken) return;
    setFieldError(undefined);
    const result = await sender.send(parsed.email, turnstileToken);
    turnstile.current?.reset();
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
      <TurnstileWidget ref={turnstile} onToken={setTurnstileToken} />
      <Button
        type="submit"
        className="min-h-11.5 w-full font-extrabold"
        disabled={!turnstileToken || sender.pending || sender.limited}
        aria-busy={sender.pending || undefined}
      >
        {ctaLabel}
      </Button>
    </form>
  );
}
