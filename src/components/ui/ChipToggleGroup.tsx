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
  /** `segmented` = track control; `pills` = outline chips; `chips` = filled-active chips. */
  variant?: "segmented" | "pills" | "chips";
  /** Soft fade at the trailing edge when the pill/chip row can scroll. */
  edgeFade?: boolean;
};

export function ChipToggleGroup<T extends string>({
  label,
  value,
  onChange,
  options,
  variant = "segmented",
  edgeFade = false,
}: ChipToggleGroupProps<T>) {
  if (variant === "pills" || variant === "chips") {
    const filled = variant === "chips";
    return (
      <div
        className={cn(
          "w-full max-w-full min-w-0 scrollbar-none overflow-x-auto",
          edgeFade &&
            "mask-[linear-gradient(90deg,#000_0%,#000_calc(100%-1.25rem),transparent)]",
        )}
      >
        <div
          role="group"
          aria-label={label}
          className={cn("flex w-max min-w-full gap-2", edgeFade && "pr-3")}
        >
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                className={cn(
                  "min-h-touch inline-flex min-w-max items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-medium whitespace-nowrap transition",
                  selected
                    ? filled
                      ? "border-transparent bg-(--accent) text-(--accent-contrast)"
                      : "border-(--accent) text-(--accent)"
                    : "border-(--border) text-(--text-secondary) hover:border-(--text-secondary) hover:text-(--text-primary)",
                )}
                onClick={() => onChange(option.value)}
              >
                {option.label}
                {option.count != null ? (
                  <span className="font-stat text-xs opacity-80">{option.count}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full min-w-0 scrollbar-none overflow-x-auto">
      <div
        role="group"
        aria-label={label}
        className="flex w-max min-w-full gap-1 rounded-lg border border-(--border) bg-(--surface) p-1"
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              className={cn(
                "min-h-touch inline-flex min-w-max flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition sm:px-3.5",
                selected
                  ? "bg-(--accent-soft) text-(--accent) ring-1 ring-(--accent)"
                  : "text-(--text-secondary) hover:bg-(--surface-elevated) hover:text-(--text-primary)",
              )}
              onClick={() => onChange(option.value)}
            >
              {option.label}
              {option.count != null ? (
                <span className="font-stat text-xs opacity-80">{option.count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
