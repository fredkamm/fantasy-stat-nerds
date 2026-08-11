import { useId, useMemo, useState } from "react";
import { cn } from "../../lib/cn";

type ComboboxOption = {
  value: string;
  label: string;
};

type ComboboxProps = {
  label: string;
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function Combobox({
  label,
  options,
  value,
  onChange,
  placeholder = "Search…",
}: ComboboxProps) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return options;
    }
    return options.filter((option) => option.label.toLowerCase().includes(q));
  }, [options, query]);

  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";

  return (
    <div className="relative w-full text-sm">
      <label className="flex flex-col gap-1.5">
        <span className="font-medium text-(--text-primary)">{label}</span>
        <input
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          className={cn(
            "min-h-touch w-full rounded-md border border-(--border) bg-(--surface) px-3",
            "text-(--text-primary) placeholder:text-(--text-secondary)",
          )}
          placeholder={placeholder}
          value={open ? query : selectedLabel}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setQuery(selectedLabel);
            setOpen(true);
          }}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 120);
          }}
        />
      </label>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-(--border) bg-(--surface) shadow-soft"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-3 text-(--text-secondary)">No matches</li>
          ) : (
            filtered.map((option) => (
              <li key={option.value} role="option" aria-selected={option.value === value}>
                <button
                  type="button"
                  className={cn(
                    "flex min-h-touch w-full items-center px-3 text-left hover:bg-(--surface-elevated)",
                    option.value === value && "bg-(--accent-soft) font-medium",
                  )}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onChange(option.value);
                    setQuery(option.label);
                    setOpen(false);
                  }}
                >
                  {option.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
