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
    <dl className={cn("flex flex-wrap gap-x-5 gap-y-2", className)}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-medium text-(--text-secondary)">{item.label}</dt>
          <dd className="text-sm font-semibold tabular-nums text-(--text-primary)">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
