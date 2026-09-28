import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { VerifyResponse } from "../../../shared/api/account";
import { verifyMagicLink } from "../../lib/api/account";
import { ApiError } from "../../lib/api/parseApiJson";
import { useAuth } from "../../lib/auth/useAuth";
import { LoadingState } from "../../components/ui/LoadingState";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

const inflight = new Map<string, Promise<VerifyResponse>>();
let pendingToken: string | null = null;

function verifyOnce(token: string): Promise<VerifyResponse> {
  const existing = inflight.get(token);
  if (existing) return existing;
  const pending = verifyMagicLink(token);
  inflight.set(token, pending);
  return pending;
}

function tokenFromHash(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const token = params.get("token")?.trim() ?? "";
  return token || null;
}

function consumeToken(): string | null {
  const fromHash = tokenFromHash();
  if (fromHash) pendingToken = fromHash;
  window.history.replaceState(null, "", "/sign-in/verify");
  return fromHash ?? pendingToken;
}

export function VerifySignInPage() {
  useDocumentTitle(formatPageTitle("Sign in"));
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [message, setMessage] = useState("Signing you in…");

  useEffect(() => {
    const token = consumeToken();
    if (!token) {
      navigate("/sign-in/expired", { replace: true });
      return;
    }

    let active = true;
    void verifyOnce(token)
      .then(async (body) => {
        await refresh();
        if (!active) return;
        navigate(body.next, { replace: true });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 410) {
          navigate("/sign-in/expired", { replace: true });
          return;
        }
        setMessage(
          error instanceof ApiError
            ? error.message
            : "We couldn't finish signing you in.",
        );
      })
      .finally(() => {
        pendingToken = null;
      });

    return () => {
      active = false;
    };
  }, [navigate, refresh]);

  return <LoadingState label={message} />;
}
