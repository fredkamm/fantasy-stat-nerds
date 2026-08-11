import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl space-y-2">
        {eyebrow ? (
          <p className="text-xs font-semibold tracking-[0.14em] text-(--accent) uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-3xl font-semibold tracking-tight text-(--text-primary) sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="text-base text-(--text-secondary)">{description}</p>
        ) : null}
      </div>
      {actions}
    </header>
  );
}
