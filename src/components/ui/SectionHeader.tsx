import type { ReactNode } from "react";

type SectionHeaderProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

export function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-(--text-primary)">
          {title}
        </h2>
        {description ? (
          <p className="max-w-prose text-sm text-(--text-secondary)">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
