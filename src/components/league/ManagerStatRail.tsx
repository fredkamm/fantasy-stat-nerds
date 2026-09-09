import { cn } from "../../lib/cn";

export type ManagerStatRailItem = {
  label: string;
  value: string | number;
};

function gridColsClass(count: number): string {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-2";
  if (count === 3) return "grid-cols-3";
  return "grid-cols-4";
}

export function ManagerStatRail({
  items,
  className,
}: {
  items: ManagerStatRailItem[];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid min-w-0 gap-x-2 gap-y-1",
        gridColsClass(items.length),
        "narrow:flex narrow:flex-wrap narrow:items-baseline narrow:gap-x-5 narrow:gap-y-1",
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex min-w-0 flex-col gap-0.5 narrow:shrink-0 narrow:flex-row narrow:items-baseline narrow:gap-1.5"
        >
          <dt className="truncate text-[11px] font-medium text-(--text-secondary) narrow:text-sm">
            {item.label}
          </dt>
          <dd className="font-stat truncate text-xs font-semibold text-(--text-primary) narrow:text-base">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
