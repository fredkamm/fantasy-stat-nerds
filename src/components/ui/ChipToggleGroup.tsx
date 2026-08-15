import { cn } from "../../lib/cn";

export type ChipOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
};

type ChipToggleGroupProps<T extends string> = {
  /** Accessible name for the group. */
  label: string;
  value: T;
  onChange: (value: NoInfer<T>) => void;
  options: ChipOption<NoInfer<T>>[];
};

export function ChipToggleGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: ChipToggleGroupProps<T>) {
  return (
    <div className="max-w-full overflow-x-auto scrollbar-none">
      <div
        role="group"
        aria-label={label}
        className="inline-flex gap-1 rounded-lg border border-(--border) bg-(--surface) p-1"
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              className={cn(
                "min-h-touch inline-flex shrink-0 items-center gap-1.5 rounded-md px-3.5 text-sm font-medium transition",
                selected
                  ? "bg-(--accent-soft) text-(--accent) ring-1 ring-(--accent)"
                  : "text-(--text-secondary) hover:bg-(--surface-elevated) hover:text-(--text-primary)",
              )}
              onClick={() => onChange(option.value)}
            >
              {option.label}
              {option.count != null ? (
                <span className="font-mono text-xs opacity-80">{option.count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
