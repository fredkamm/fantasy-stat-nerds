import { cn } from "../../lib/cn";

export type H2hUnderlineItem<T extends string> = {
  id: T;
  label: string;
};

export function H2hUnderlineNav<T extends string>({
  label,
  value,
  onChange,
  items,
  gap,
  className,
}: {
  label: string;
  value: T;
  onChange: (id: T) => void;
  items: Array<H2hUnderlineItem<T>>;
  /** View row is 28px apart. Section row is 22px apart with a little space above. */
  gap: "views" | "sections";
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "flex h-11 border-b border-(--border)",
        gap === "views" ? "mb-5 gap-7 min-[900px]:mb-4" : "mt-3 gap-5.5",
        className,
      )}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center border-b-2 text-[15px] font-semibold whitespace-nowrap",
              selected
                ? "border-(--accent) text-(--text-primary)"
                : "border-transparent text-(--text-secondary)",
            )}
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
