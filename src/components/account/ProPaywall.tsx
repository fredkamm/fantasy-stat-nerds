import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { PRO_PLANS, type ProPlanKey } from "../../../shared/api/billing";
import { startCheckout } from "../../lib/api/billing";
import { ApiError } from "../../lib/api/parseApiJson";
import { cn } from "../../lib/cn";
import { useAuth } from "../../lib/auth/useAuth";
import { PlanBadge } from "./PlanBadge";
import { Button } from "../ui/Button";

const PLAN_ORDER: ProPlanKey[] = ["yearly", "six_month", "monthly"];

const CHECKS = [
  "Spots empty slots and byes",
  "Flags injured starters",
  "Finds bench players projected higher",
] as const;

export function ProPaywall() {
  const { refresh } = useAuth();
  const [selected, setSelected] = useState<ProPlanKey>("yearly");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onUpgrade() {
    setPending(true);
    setError(null);
    try {
      const result = await startCheckout(selected);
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
    <section>
      <PlanBadge plan="pro" />
      <h1 className="font-display mt-3 text-2xl font-bold tracking-tight">
        Fix lineups before kickoff
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
        Lineup checks the starting lineup in each of your Sleeper leagues and suggests
        swaps.
      </p>
      <ul className="mt-4 space-y-2">
        {CHECKS.map((line) => (
          <li
            key={line}
            className="flex items-center gap-2 text-sm text-(--text-primary)"
          >
            <Check aria-hidden className="size-4 shrink-0 text-(--accent)" />
            {line}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-col gap-2" role="radiogroup" aria-label="Pro plan">
        {PLAN_ORDER.map((key) => {
          const plan = PRO_PLANS[key];
          const isSelected = selected === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelected(key)}
              className={cn(
                "flex items-center gap-3 rounded-md border bg-(--surface) px-3.5 py-3 text-left",
                isSelected ? "border-(--accent)" : "border-(--border)",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full border",
                  isSelected
                    ? "border-(--accent) bg-(--accent)"
                    : "border-(--text-secondary)",
                )}
              >
                {isSelected ? (
                  <span className="size-1.5 rounded-full bg-(--surface)" />
                ) : null}
              </span>
              <span className="min-w-0 flex-1 font-semibold text-(--text-primary)">
                {plan.name}
              </span>
              <span className="text-right">
                <span className="block font-semibold text-(--text-primary)">
                  {plan.price}
                </span>
                {plan.perMonth ? (
                  <span className="block text-[13px] text-(--text-secondary)">
                    {plan.perMonth}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <Button
        type="button"
        className="mt-3 w-full font-extrabold"
        disabled={pending}
        onClick={() => void onUpgrade()}
      >
        {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
        Upgrade to Pro
      </Button>
      {error ? <p className="mt-3 text-sm text-(--danger)">{error}</p> : null}
      <p className="mt-3 text-sm text-(--text-secondary)">Cancel anytime from Account.</p>
    </section>
  );
}
