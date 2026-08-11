import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

type TabItem = {
  id: string;
  label: string;
  panel: ReactNode;
};

type TabsProps = {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
};

export function Tabs({ items, value, onChange, label }: TabsProps) {
  const active = items.find((item) => item.id === value) ?? items[0];

  if (!active) {
    return null;
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="flex gap-1 overflow-x-auto border-b border-(--border) pb-px"
      >
        {items.map((item) => {
          const selected = item.id === active.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              id={`tab-${item.id}`}
              aria-controls={`panel-${item.id}`}
              className={cn(
                "min-h-touch shrink-0 rounded-t-md px-4 text-sm font-medium transition",
                selected
                  ? "border border-b-0 border-(--border) bg-(--surface) text-(--text-primary)"
                  : "text-(--text-secondary) hover:text-(--text-primary)",
              )}
              onClick={() => onChange(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`panel-${active.id}`}
        aria-labelledby={`tab-${active.id}`}
        className="pt-4"
      >
        {active.panel}
      </div>
    </div>
  );
}
