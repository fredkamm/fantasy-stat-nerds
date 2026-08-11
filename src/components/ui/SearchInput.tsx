import { Search } from "lucide-react";
import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type SearchInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export function SearchInput({ label, id, className, ...props }: SearchInputProps) {
  const inputId = id ?? "search";

  return (
    <label className="relative block w-full" htmlFor={inputId}>
      <span className="sr-only">{label}</span>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-(--text-secondary)"
      />
      <input
        id={inputId}
        type="search"
        className={cn(
          "min-h-touch w-full rounded-md border border-(--border) bg-(--surface) py-2 pr-3 pl-10",
          "text-(--text-primary) placeholder:text-(--text-secondary)",
          className,
        )}
        {...props}
      />
    </label>
  );
}
