import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import {
  segmentedTabBarClassName,
  segmentedTabTriggerClassName,
} from "./segmentedTabs";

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
          className={segmentedTabBarClassName}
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
                  segmentedTabTriggerClassName(selected),
                  "flex-1 justify-center px-3",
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
