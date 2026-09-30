import { useState } from "react";
import { PRO_PRICE_LABEL } from "../../../shared/api/billing";
import { startCheckout } from "../../lib/api/billing";
import { ApiError } from "../../lib/api/parseApiJson";
import { useAuth } from "../../lib/auth/useAuth";
import { Button } from "../ui/Button";

export function ProPaywall() {
  const { refresh } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onUpgrade() {
    setPending(true);
    setError(null);
    try {
      const result = await startCheckout();
      if (result === "already_pro") {
        await refresh();
        setPending(false);
      }
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Billing couldn't be started. Try again.",
      );
      setPending(false);
    }
  }

  return (
    <section className="rounded-lg border border-(--border) bg-(--surface) p-5 sm:p-6">
      <p className="text-xs font-semibold tracking-wide text-(--warning)">PRO</p>
      <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight">
        Upgrade to Pro
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
        {PRO_PRICE_LABEL}
      </p>
      <Button
        type="button"
        className="mt-5 w-full font-extrabold"
        disabled={pending}
        onClick={() => void onUpgrade()}
      >
        Upgrade to Pro
      </Button>
      {error ? <p className="mt-3 text-sm text-(--danger)">{error}</p> : null}
    </section>
  );
}
