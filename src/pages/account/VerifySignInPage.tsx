import { useEffect, useRef, useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { useNavigate } from "react-router";
import { MAGIC_LINK_TTL_MINUTES } from "../../../shared/api/account";
import { AuthScreen } from "../../components/account/AuthScreen";
import { IconWell } from "../../components/ui/IconWell";
import { Button } from "../../components/ui/Button";
import { verifyMagicLink } from "../../lib/api/account";
import { ApiError } from "../../lib/api/parseApiJson";
import { takeReturnTo } from "../../lib/auth/returnTo";
import { useAuth } from "../../lib/auth/useAuth";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

const VERIFY_TOKEN_KEY = "fsn.verifyToken";
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

function readVerifyToken(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  if (window.location.hash) {
    const fromHash = params.get("token")?.trim() ?? "";
    return TOKEN_SHAPE.test(fromHash) ? fromHash : null;
  }
  const stored = sessionStorage.getItem(VERIFY_TOKEN_KEY)?.trim() ?? "";
  return TOKEN_SHAPE.test(stored) ? stored : null;
}

export function VerifySignInPage() {
  useDocumentTitle(formatPageTitle("Sign in"));
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [token] = useState(readVerifyToken);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);

  useEffect(() => {
    if (token) sessionStorage.setItem(VERIFY_TOKEN_KEY, token);
    else sessionStorage.removeItem(VERIFY_TOKEN_KEY);
    window.history.replaceState(null, "", "/sign-in/verify");
    if (!token) navigate("/sign-in/expired", { replace: true });
  }, [navigate, token]);

  async function onSignIn() {
    if (!token || pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const body = await verifyMagicLink(token);
      sessionStorage.removeItem(VERIFY_TOKEN_KEY);
      await refresh();
      const next =
        body.next === "/my-leagues" ? (takeReturnTo() ?? body.next) : body.next;
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 410) {
        sessionStorage.removeItem(VERIFY_TOKEN_KEY);
        navigate("/sign-in/expired", { replace: true });
        return;
      }
      setError(
        err instanceof ApiError ? err.message : "We couldn't finish signing you in.",
      );
      pendingRef.current = false;
      setPending(false);
    }
  }

  if (!token) return null;

  return (
    <AuthScreen
      icon={<IconWell icon={Mail} tone="accent" size="lg" />}
      title="You're almost in"
      description="Tap below to finish signing in on this device."
    >
      <Button
        type="button"
        className="min-h-11.5 w-full font-extrabold"
        disabled={pending}
        aria-busy={pending || undefined}
        onClick={() => void onSignIn()}
      >
        {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
        Sign in to Fantasy Stat Nerds
      </Button>
      <p className="mt-3 text-center text-xs text-(--text-secondary)">
        This link works once and expires {MAGIC_LINK_TTL_MINUTES} minutes after it was
        sent.
      </p>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-(--danger)">
          {error}
        </p>
      ) : null}
    </AuthScreen>
  );
}
