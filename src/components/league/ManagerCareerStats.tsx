import { cn } from "../../lib/cn";
import { Card } from "../ui/Card";
import type { ManagerStatRailItem } from "./ManagerStatRail";

export function ManagerCareerStats({
  items,
  label = "Career",
  align = "start",
}: {
  items: ManagerStatRailItem[];
  label?: string;
  align?: "start" | "center";
}) {
  return (
    <Card as="section" aria-label={label}>
      <dl
        className={cn(
          "grid gap-x-4 gap-y-3",
          items.length > 4
            ? "grid-cols-3 narrow:grid-cols-6"
            : "grid-cols-2 narrow:grid-cols-4",
          align === "center" && "justify-items-center text-center",
        )}
      >
        {items.map((item) => (
          <div key={item.label} className="flex min-w-0 flex-col gap-0.5">
            <dt className="max-w-full truncate text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              {item.label}
            </dt>
            <dd className="font-stat max-w-full truncate text-base font-semibold text-(--text-primary) sm:text-lg">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
