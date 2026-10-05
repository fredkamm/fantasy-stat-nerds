import { useEffect, useRef, useState } from "react";
import { ApiError } from "../api/parseApiJson";
import { sendMagicLink } from "../api/account";

const FALLBACK_RETRY_SECONDS = 60;

export function useSignInLinkSender() {
  const [pending, setPending] = useState(false);
  const [limited, setLimited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  async function send(email: string, turnstileToken: string): Promise<"sent" | "failed"> {
    setPending(true);
    setError(null);
    try {
      await sendMagicLink(email, turnstileToken);
      return "sent";
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        const seconds = err.retryAfterSeconds ?? FALLBACK_RETRY_SECONDS;
        setLimited(true);
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setLimited(false), seconds * 1000);
        return "failed";
      }
      setError(
        err instanceof ApiError
          ? err.message
          : "We couldn't send the email. Try again later.",
      );
      return "failed";
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  return { pending, limited, error, send };
}
