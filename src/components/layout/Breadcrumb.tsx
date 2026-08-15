import { Link } from "react-router";
import { ChevronRight } from "lucide-react";

export type BreadcrumbItem = {
  label: string;
  to?: string;
};

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex min-w-0 flex-wrap items-center gap-1 text-sm">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-1">
            {index > 0 ? (
              <ChevronRight
                aria-hidden
                className="size-3.5 shrink-0 text-(--text-secondary)"
              />
            ) : null}
            {item.to ? (
              <Link
                to={item.to}
                className="min-h-touch inline-flex items-center font-semibold text-(--accent) hover:underline"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className="truncate font-medium text-(--text-secondary)"
                aria-current="page"
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
