import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";

export type SelectOption = {
  value: string;
  label: string;
  /** Consecutive options with a different group render a labeled divider. */
  group?: string;
  /** Replaces the selected check on the right. */
  trailing?: ReactNode;
  /** Muted row, used for leagues that could not be checked. */
  muted?: boolean;
};

type SelectProps = {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  id?: string;
  className?: string;
  disabled?: boolean;
  /** Hide the field label visually; it remains the accessible name. */
  labelHidden?: boolean;
  /** Replace the default value + chevron trigger. */
  children?: ReactNode;
  triggerClassName?: string;
  menuAlign?: "start" | "end";
  /** Shown in the closed trigger, before the chevron. */
  triggerTrailing?: ReactNode;
  /** Shown in the closed trigger, before the selected label. */
  triggerLeading?: ReactNode;
  /** Extra row under the options, such as "Show N more". */
  footer?: ReactNode;
  /** Selected row check. Plain lists can hide it. */
  showSelectedMark?: boolean;
};

export function Select({
  label,
  options,
  value,
  onChange,
  id,
  className,
  disabled,
  labelHidden = false,
  children,
  triggerClassName,
  menuAlign = "start",
  triggerTrailing,
  triggerLeading,
  footer,
  showSelectedMark = true,
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const listId = `${selectId}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState<number | null>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const activeIndex = highlight ?? selectedIndex;
  const selected = options[selectedIndex] ?? options[0];
  const activeOption = options[activeIndex];

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
      setHighlight(null);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        setHighlight(null);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function close() {
    setOpen(false);
    setHighlight(null);
  }

  function choose(next: string) {
    onChange(next);
    close();
  }

  function moveActive(delta: number) {
    setHighlight((current) => {
      const from = current ?? selectedIndex;
      return Math.min(options.length - 1, Math.max(0, from + delta));
    });
  }

  function toggleOpen() {
    if (disabled) return;
    setOpen((isOpen) => {
      if (isOpen) setHighlight(null);
      return !isOpen;
    });
  }

  function onTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveActive(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveActive(-1);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const option = options[activeIndex];
      if (option) choose(option.value);
      return;
    }
    if (!open) return;
    if (event.key === "Home") {
      event.preventDefault();
      setHighlight(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setHighlight(options.length - 1);
    }
  }

  function onListKeyDown(event: ReactKeyboardEvent<HTMLUListElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setHighlight(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setHighlight(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) choose(option.value);
    }
  }

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative flex flex-col text-sm",
        !labelHidden && "gap-1.5",
        className ?? "w-full",
      )}
    >
      <span
        id={`${selectId}-label`}
        className={cn("font-medium text-(--text-primary)", labelHidden && "sr-only")}
      >
        {label}
      </span>
      <button
        id={selectId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${selectId}-label`}
        aria-activedescendant={
          open && activeOption ? `${selectId}-opt-${activeOption.value}` : undefined
        }
        className={cn(
          children
            ? "min-h-touch flex w-full min-w-0 items-center rounded-lg text-left transition hover:bg-(--surface-elevated)"
            : "min-h-touch shadow-soft flex w-full items-center justify-between gap-3 rounded-lg border border-(--border) bg-(--surface) px-3.5 text-left text-sm font-medium text-(--text-primary) transition hover:border-(--accent) hover:bg-(--surface-elevated)",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)",
          open && "relative z-30",
          open &&
            (children
              ? "bg-(--surface-elevated)"
              : "border-(--accent) bg-(--surface-elevated)"),
          disabled && "cursor-not-allowed opacity-60",
          triggerClassName,
        )}
        onClick={toggleOpen}
        onKeyDown={onTriggerKeyDown}
      >
        {children ?? (
          <>
            {triggerLeading}
            <span className="min-w-0 truncate">{selected?.label ?? "Select"}</span>
            <span className="ml-auto flex shrink-0 items-center gap-2">
              {triggerTrailing}
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-4 shrink-0 text-(--text-secondary) transition-transform",
                  open && "rotate-180 text-(--accent)",
                )}
              />
            </span>
          </>
        )}
      </button>

      {open ? (
        <div
          aria-hidden
          className="fixed inset-0 z-20 bg-black/60"
          onPointerDown={(event) => {
            event.preventDefault();
            close();
          }}
        />
      ) : null}

      {open ? (
        <ul
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={`${selectId}-label`}
          className={cn(
            "absolute top-full z-30 mt-2 max-h-72 min-w-56 overflow-y-auto rounded-lg border border-(--border)",
            "shadow-soft bg-(--surface) p-1",
            menuAlign === "end" ? "right-0 w-[min(18rem,85vw)]" : "w-full",
          )}
          onKeyDown={onListKeyDown}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            const prevGroup = options[index - 1]?.group;
            const showGroup = Boolean(option.group) && option.group !== prevGroup;
            const hasTrailing = option.trailing != null;
            return (
              <li key={option.value} role="presentation">
                {showGroup ? (
                  <div
                    className={cn(
                      "mx-2 mb-1 px-1 pt-2 text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase",
                      index > 0 && "mt-1 border-t border-(--border) pt-2.5",
                    )}
                  >
                    {option.group}
                  </div>
                ) : null}
                <div
                  id={`${selectId}-opt-${option.value}`}
                  role="option"
                  aria-selected={isSelected}
                  className={cn(
                    "min-h-touch flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-sm",
                    isSelected && hasTrailing && "bg-(--surface-elevated) font-medium",
                    isSelected &&
                      !hasTrailing &&
                      "bg-(--accent-soft) font-medium text-(--accent)",
                    !isSelected && "text-(--text-primary)",
                    option.muted && "text-(--text-secondary)",
                    isActive && !isSelected && "bg-(--surface-elevated)",
                  )}
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => choose(option.value)}
                >
                  <span className="min-w-0 truncate">{option.label}</span>
                  {hasTrailing ? (
                    option.trailing
                  ) : isSelected && showSelectedMark ? (
                    <Check aria-hidden className="size-4 shrink-0" />
                  ) : null}
                </div>
              </li>
            );
          })}
          {footer ? (
            <li className="border-t border-(--border) px-3 py-2" role="presentation">
              {footer}
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
