import { useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { Mail } from "lucide-react";
import { MAGIC_LINK_TTL_MINUTES } from "../../../shared/api/account";
import { AuthScreen } from "../../components/account/AuthScreen";
import { RateLimitNotice } from "../../components/account/RateLimitNotice";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "../../components/account/TurnstileWidget";
import { IconWell } from "../../components/ui/IconWell";
import { Button } from "../../components/ui/Button";
import {
  clearSignInEmail,
  readSignInEmail,
  writeSignInEmail,
} from "../../lib/auth/signInEmail";
import { useSignInLinkSender } from "../../lib/auth/useSignInLinkSender";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function CheckEmailPage() {
  useDocumentTitle(formatPageTitle("Sign in"));
  const location = useLocation();
  const stateEmail =
    typeof location.state === "object" &&
    location.state &&
    "email" in location.state &&
    typeof location.state.email === "string"
      ? location.state.email
      : "";
  const email = stateEmail || readSignInEmail();
  const sender = useSignInLinkSender();
  const [resent, setResent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileWidgetHandle>(null);

  if (!email) return <Navigate to="/sign-in" replace />;

  async function resend() {
    if (!turnstileToken) return;
    setResent(false);
    const result = await sender.send(email, turnstileToken);
    turnstile.current?.reset();
    if (result !== "sent") return;
    if (result !== "sent") return;
    writeSignInEmail(email);
    setResent(true);
  }

  return (
    <AuthScreen
      icon={<IconWell icon={Mail} tone="accent" size="lg" />}
      title="Check your email"
      description={
        <p>
          We sent a link to <strong className="text-(--text-primary)">{email}</strong>.
          Open it on this device to finish signing in. It expires in{" "}
          {MAGIC_LINK_TTL_MINUTES} minutes.
        </p>
      }
    >
      <div className="space-y-3">
        <TurnstileWidget ref={turnstile} onToken={setTurnstileToken} />
        <Button
          type="button"
          variant="secondary"
          className="w-full font-bold"
          disabled={!turnstileToken || sender.pending || sender.limited}
          aria-busy={sender.pending || undefined}
          onClick={() => void resend()}
        >
          Resend link
        </Button>
        {resent ? (
          <p role="status" className="text-center text-sm text-(--text-secondary)">
            We sent a new link.
          </p>
        ) : null}
        {sender.limited ? <RateLimitNotice /> : null}
        {sender.error ? (
          <p role="alert" className="text-center text-sm text-(--danger)">
            {sender.error}
          </p>
        ) : null}
        <p className="text-center">
          <Link
            to="/sign-in"
            className="min-h-touch inline-flex items-center text-sm text-(--text-secondary)"
            onClick={() => clearSignInEmail()}
          >
            Use a different email
          </Link>
        </p>
      </div>
    </AuthScreen>
  );
}
