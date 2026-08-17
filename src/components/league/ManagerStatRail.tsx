import { cn } from "../../lib/cn";

export type ManagerStatRailItem = {
  label: string;
  value: string | number;
};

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
        "flex flex-wrap items-baseline gap-x-5 gap-y-1",
        "max-narrow:flex-nowrap max-narrow:gap-x-2.5 max-narrow:overflow-x-auto",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="flex shrink-0 items-baseline gap-1.5">
          <dt className="text-sm font-medium whitespace-nowrap text-(--text-secondary) max-narrow:text-[11px]">
            {item.label}
          </dt>
          <dd className="font-stat text-base font-semibold whitespace-nowrap tabular-nums text-(--text-primary) max-narrow:text-xs">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
