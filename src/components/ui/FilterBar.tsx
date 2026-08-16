import type { ReactNode } from "react";

type FilterBarProps = {
  children: ReactNode;
  actions?: ReactNode;
  /** Result summary shown while a filter is narrowing the list. */
  status?: ReactNode;
};

export function FilterBar({ children, actions, status }: FilterBarProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {children}
        </div>
        {actions ? <div className="flex shrink-0 self-stretch">{actions}</div> : null}
      </div>
      {status ? (
        <p className="text-sm text-(--text-secondary)" role="status">
          {status}
        </p>
      ) : null}
    </div>
  );
}
