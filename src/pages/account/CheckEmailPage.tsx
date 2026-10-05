import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Loader2, Mail } from "lucide-react";
import { MAGIC_LINK_TTL_MINUTES } from "../../../shared/api/account";
import { AuthScreen } from "../../components/account/AuthScreen";
import { RateLimitNotice } from "../../components/account/RateLimitNotice";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "../../components/account/TurnstileWidget";
import { IconWell } from "../../components/ui/IconWell";
import { Button } from "../../components/ui/Button";
import { verifySignInCode } from "../../lib/api/account";
import { ApiError } from "../../lib/api/parseApiJson";
import {
  clearSignInEmail,
  readSignInEmail,
  writeSignInEmail,
} from "../../lib/auth/signInEmail";
import { finishSignIn } from "../../lib/auth/finishSignIn";
import { useAuth } from "../../lib/auth/useAuth";
import { useSignInLinkSender } from "../../lib/auth/useSignInLinkSender";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function CheckEmailPage() {
  useDocumentTitle(formatPageTitle("Sign in"));
  const navigate = useNavigate();
  const { refresh } = useAuth();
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
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resent, setResent] = useState(false);
  const turnstile = useRef<TurnstileWidgetHandle>(null);
  const previousCodeLength = useRef(0);
  const verifyLock = useRef(false);

  async function verify() {
    if (code.length !== 6 || verifying || verifyLock.current) return;
    verifyLock.current = true;
    setVerifying(true);
    setCodeError(null);
    try {
      const body = await verifySignInCode(email, code);
      await finishSignIn(body, refresh, navigate);
    } catch (err) {
      setCodeError(
        err instanceof ApiError ? err.message : "We couldn't finish signing you in.",
      );
      verifyLock.current = false;
      setVerifying(false);
    }
  }

  useEffect(() => {
    const previous = previousCodeLength.current;
    previousCodeLength.current = code.length;
    if (previous === 6 || code.length !== 6) return;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    void verify();
    // verify reads the code from this render; re-running on every identity would retry a wrong code.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (!email) return <Navigate to="/sign-in" replace />;

  async function resend() {
    if (!turnstileToken) return;
    const result = await sender.send(email, turnstileToken);
    turnstile.current?.reset();
    if (result !== "sent") return;
    writeSignInEmail(email);
    setCode("");
    setCodeError(null);
    setResent(true);
  }

  return (
    <AuthScreen
      icon={<IconWell icon={Mail} tone="accent" size="lg" />}
      title="Check your email"
      description={
        <p>
          We sent a code to {email}. It expires in {MAGIC_LINK_TTL_MINUTES} minutes.
        </p>
      }
    >
      <div className="space-y-3">
        <CodeBoxes value={code} disabled={verifying} onChange={setCode} />
        {codeError ? (
          <p role="alert" className="text-center text-sm text-(--danger)">
            {codeError}
          </p>
        ) : null}
        <Button
          type="button"
          className="min-h-11.5 w-full font-extrabold"
          disabled={code.length !== 6 || verifying}
          aria-busy={verifying || undefined}
          onClick={() => void verify()}
        >
          {verifying ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
          {verifying ? "Verifying…" : "Verify code"}
        </Button>
        <p className="rounded-md border border-(--border) bg-(--surface) px-3 py-2.5 text-sm text-(--text-secondary)">
          Enter the 6-digit code from your email to finish signing in.
        </p>
        <TurnstileWidget ref={turnstile} onToken={setTurnstileToken} />
        <Button
          type="button"
          variant="secondary"
          className="w-full font-bold"
          disabled={!turnstileToken || sender.pending || sender.limited}
          aria-busy={sender.pending || undefined}
          onClick={() => void resend()}
        >
          Resend code
        </Button>
        {resent ? (
          <p role="status" className="text-center text-sm text-(--text-secondary)">
            We sent a new code.
          </p>
        ) : null}
        {sender.limited ? <RateLimitNotice /> : null}
        {sender.error ? (
          <p role="alert" className="text-center text-sm text-(--danger)">
            {sender.error}
          </p>
        ) : null}
        <p className="text-center text-sm text-(--text-secondary)">
          Don&apos;t see it? Check your spam folder.
        </p>
        <p className="text-center">
          <Link
            to="/sign-in"
            className="min-h-touch inline-flex items-center text-sm text-(--accent)"
            onClick={() => clearSignInEmail()}
          >
            Use a different email
          </Link>
        </p>
      </div>
    </AuthScreen>
  );
}

function CodeBoxes({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled: boolean;
  onChange: (next: string) => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  function write(next: string) {
    const digits = next.replace(/\D/g, "").slice(0, 6);
    onChange(digits);
    const focusAt = Math.min(digits.length, 5);
    refs.current[focusAt]?.focus();
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    event.preventDefault();
    write(pasted);
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Backspace") return;
    if (value[index]) return;
    event.preventDefault();
    if (index === 0) return;
    onChange(value.slice(0, index - 1));
    refs.current[index - 1]?.focus();
  }

  return (
    <div className="flex justify-center gap-2">
      {Array.from({ length: 6 }, (_, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          value={value[index] ?? ""}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1} of 6`}
          className="size-11 rounded-md border border-(--border) bg-(--surface) text-center text-lg font-bold text-(--text-primary) outline-none focus:border-(--accent) focus:ring-3 focus:ring-(--accent-soft)"
          onPaste={onPaste}
          onKeyDown={(event) => onKeyDown(index, event)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "");
            if (digits.length > 1) {
              write(value.slice(0, index) + digits);
              return;
            }
            const chars = Array.from({ length: 6 }, (__, slot) => value[slot] ?? "");
            chars[index] = digits;
            const next = chars.join("").replace(/\s/g, "");
            onChange(next);
            if (digits && index < 5) refs.current[index + 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}
