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
      <div className="max-w-full overflow-x-auto">
        <div
          role="tablist"
          aria-label={label}
          className="inline-flex gap-1 rounded-lg border border-(--border) bg-(--surface) p-1"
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
                  "min-h-touch shrink-0 rounded-md px-5 text-sm font-semibold tracking-wide transition",
                  selected
                    ? "shadow-glow bg-(--accent) text-(--accent-contrast)"
                    : "text-(--text-secondary) hover:bg-(--surface-elevated) hover:text-(--text-primary)",
                )}
                onClick={() => onChange(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
      <div
        role="tabpanel"
        id={`panel-${active.id}`}
        aria-labelledby={`tab-${active.id}`}
        className="pt-5"
      >
        {active.panel}
      </div>
    </div>
  );
}
