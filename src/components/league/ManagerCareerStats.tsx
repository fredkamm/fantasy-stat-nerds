import { cn } from "../../lib/cn";
import { Card } from "../ui/Card";
import type { ManagerStatRailItem } from "./ManagerStatRail";

export function ManagerCareerStats({ items }: { items: ManagerStatRailItem[] }) {
  return (
    <Card as="section" aria-label="Career">
      <dl
        className={cn(
          "grid gap-x-4 gap-y-3",
          items.length > 4 ? "grid-cols-3 narrow:grid-cols-6" : "grid-cols-2 narrow:grid-cols-4",
        )}
      >
        {items.map((item) => (
          <div key={item.label} className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              {item.label}
            </dt>
            <dd className="font-stat truncate text-base font-semibold text-(--text-primary) sm:text-lg">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
