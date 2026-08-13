import type { ReactNode } from "react";
import {
  segmentedTabListClassName,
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
          className={segmentedTabListClassName}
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
                className={segmentedTabTriggerClassName(selected)}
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
