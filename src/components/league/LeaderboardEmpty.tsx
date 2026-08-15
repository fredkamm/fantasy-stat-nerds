import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn";
import { IconWell } from "./IconWell";

export function LeaderboardEmpty({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-(--border) bg-(--surface-elevated) px-6 text-center">
      {Icon ? <IconWell icon={Icon} tone="accent" /> : null}
      <p className={cn("font-display font-semibold text-(--text-primary)", Icon && "mt-3")}>
        {title}
      </p>
      {description ? (
        <p className="mt-1 max-w-[18rem] text-sm text-(--text-secondary)">{description}</p>
      ) : null}
    </div>
  );
}
