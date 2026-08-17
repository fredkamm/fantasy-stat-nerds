import { BadgeCheck, UserMinus } from "lucide-react";
import { cn } from "../../lib/cn";

export function MembershipStatusIcon({
  status,
  size = "sm",
}: {
  status: "current" | "former" | "unresolved";
  size?: "sm" | "md";
}) {
  if (status === "unresolved") return null;

  const isCurrent = status === "current";
  const label = isCurrent ? "Current" : "Alumni";
  const Icon = isCurrent ? BadgeCheck : UserMinus;

  return (
    <span
      className={cn(
        "relative z-10 inline-flex shrink-0",
        isCurrent ? "text-(--success)" : "text-(--text-secondary)",
      )}
      title={label}
      aria-label={label}
    >
      <Icon
        aria-hidden
        className={size === "md" ? "size-5" : "size-4"}
        strokeWidth={2.25}
      />
    </span>
  );
}
