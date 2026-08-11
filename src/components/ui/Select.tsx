import type { SelectHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: SelectOption[];
};

export function Select({ label, options, id, className, ...props }: SelectProps) {
  const selectId = id ?? props.name ?? label.replace(/\s+/g, "-").toLowerCase();

  return (
    <label className="flex w-full flex-col gap-1.5 text-sm" htmlFor={selectId}>
      <span className="font-medium text-(--text-primary)">{label}</span>
      <select
        id={selectId}
        className={cn(
          "min-h-touch w-full rounded-md border border-(--border) bg-(--surface) px-3",
          "text-(--text-primary)",
          className,
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
