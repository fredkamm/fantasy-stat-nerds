import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { MainContainer } from "../../components/layout/MainContainer";
import { useAuth } from "../../lib/auth/useAuth";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

const POLL_MS = 2_000;
const GIVE_UP_MS = 30_000;

export function ConfirmingPaymentPage() {
  useDocumentTitle(formatPageTitle("Pro"));
  const navigate = useNavigate();
  const { me, refresh } = useAuth();
  const [gaveUp, setGaveUp] = useState(false);
  const isPro = me?.user.plan === "pro";

  useEffect(() => {
    if (!isPro) return;
    navigate("/tools/lineup", { replace: true });
  }, [isPro, navigate]);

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

  if (isPro) return null;

  return (
    <MainContainer className="max-w-md px-4 py-8">
      <section>
        {gaveUp ? (
          <p className="text-sm leading-relaxed text-(--text-secondary)">
            Your payment went through. It can take a minute to show up. Refresh this page
            shortly.
          </p>
        ) : (
          <>
            <div className="flex size-12 items-center justify-center rounded-lg bg-(--accent-soft)">
              <Loader2 aria-hidden className="size-5 animate-spin text-(--accent)" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-bold tracking-tight">
              Confirming your payment
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
              This usually takes a few seconds. You can stay on this page.
            </p>
          </>
        )}
      </section>
    </MainContainer>
  );
}
