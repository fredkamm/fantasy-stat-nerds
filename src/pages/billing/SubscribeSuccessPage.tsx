import { useEffect, useState } from "react";
import { Link } from "react-router";
import { MainContainer } from "../../components/layout/MainContainer";
import { useAuth } from "../../lib/auth/useAuth";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

const POLL_MS = 2_000;
const GIVE_UP_MS = 30_000;

export function SubscribeSuccessPage() {
  useDocumentTitle(formatPageTitle("Pro"));
  const { me, refresh } = useAuth();
  const [gaveUp, setGaveUp] = useState(false);
  const isPro = me?.user.plan === "pro";

  useEffect(() => {
    if (isPro) return;
    const started = Date.now();
    void refresh();
    const id = window.setInterval(() => {
      if (Date.now() - started >= GIVE_UP_MS) {
        setGaveUp(true);
        window.clearInterval(id);
        return;
      }
      void refresh();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [isPro, refresh]);

  return (
    <MainContainer className="max-w-md px-4 py-8">
      <section className="rounded-lg border border-(--border) bg-(--surface) p-5">
        {isPro ? (
          <>
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              You're in
            </h1>
            <div className="mt-5 flex flex-col gap-3">
              <Link
                to="/tools/lineup"
                className="min-h-touch inline-flex w-full items-center justify-center rounded-md bg-(--accent) text-sm font-semibold text-(--accent-contrast)"
              >
                Open Lineup
              </Link>
              <Link
                to="/tools"
                className="inline-flex w-full items-center justify-center text-sm text-(--text-secondary)"
              >
                Go to Tools
              </Link>
            </div>
          </>
        ) : gaveUp ? (
          <>
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              Your payment went through
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
              Your payment went through. It can take a minute to show up. Refresh this
              page shortly.
            </p>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              Confirming your payment
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
              Stripe is finishing the subscription. This page updates on its own.
            </p>
          </>
        )}
      </section>
    </MainContainer>
  );
}
