import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

type FilterBarProps = {
  children: ReactNode;
  actions?: ReactNode;
  /** Result summary; always rendered so applying a filter never shifts layout. */
  status?: ReactNode;
  className?: string;
};

export function FilterBar({ children, actions, status, className }: FilterBarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">{children}</div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <p className="text-sm text-(--text-secondary)" role="status">
          {status}
        </p>
        {actions}
      </div>
    </div>
  );
}
