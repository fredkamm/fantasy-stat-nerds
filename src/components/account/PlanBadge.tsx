export function PlanBadge({ plan }: { plan: "free" | "pro" }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-(--border) px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${plan === "pro" ? "text-(--warning)" : "text-(--text-secondary)"}`}
    >
      {plan === "pro" ? "PRO" : "FREE"}
    </span>
  );
}
