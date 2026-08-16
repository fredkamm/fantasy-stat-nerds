import { cn } from "../../lib/cn";

export type ManagerStatRailItem = {
  label: string;
  value: string | number;
};

const colClass: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-5",
  6: "sm:grid-cols-6",
};

export function ManagerStatRail({ items }: { items: ManagerStatRailItem[] }) {
  const cols = items.length;
  return (
    <dl
      className={cn(
        "divide-y divide-(--border) overflow-hidden rounded-md border border-(--border) bg-(--surface-elevated) sm:grid sm:divide-x sm:divide-y-0",
        colClass[cols] ?? "sm:grid-cols-4",
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-baseline justify-between gap-4 px-3 py-2.5 sm:block sm:px-3 sm:py-2 sm:text-left"
        >
          <dt className="text-sm text-(--text-secondary) sm:text-[11px] sm:font-semibold sm:tracking-[0.12em] sm:uppercase">
            {item.label}
          </dt>
          <dd className="font-mono text-base font-semibold tabular-nums text-(--text-primary) sm:mt-0.5 sm:text-sm">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
