export function PlanBadge({ plan }: { plan: "free" | "pro" }) {
  const pro = plan === "pro";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-1.75 py-0.75 text-[10px] font-extrabold tracking-wide ${
        pro
          ? "border border-(--pro)/45 bg-(--pro)/8 text-(--pro)"
          : "border border-(--border) text-(--text-secondary)"
      }`}
    >
      {pro ? "PRO" : "FREE"}
    </span>
  );
}
