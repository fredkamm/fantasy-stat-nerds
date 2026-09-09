import { cn } from "../../lib/cn";
import type { ManagerStatRailItem } from "./ManagerStatRail";

type ManagerCareerStatsProps = {
  items: ManagerStatRailItem[];
  className?: string;
};

/** Horizontal career stats chip strip (Manager Profile). */
export function ManagerCareerStats({ items, className }: ManagerCareerStatsProps) {
  if (items.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Career"
      className={cn(
        "min-w-0 overflow-x-auto scrollbar-none mask-[linear-gradient(90deg,#000_0%,#000_calc(100%-1.25rem),transparent)]",
        className,
      )}
    >
      <dl className="flex w-max gap-2 pr-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex min-w-18 flex-col gap-0.5 rounded-lg border border-(--border) bg-(--surface) px-3 py-2"
          >
            <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              {item.label}
            </dt>
            <dd className="font-stat text-sm font-semibold whitespace-nowrap text-(--text-primary)">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
