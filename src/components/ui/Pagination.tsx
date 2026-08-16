import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

type PaginationProps = {
  /** 1-based current page. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Accessible name, e.g. "Portfolio pages". */
  label: string;
  /** Row range summary, e.g. "1-25 of 151 players". */
  summary?: string;
};

export function Pagination({
  page,
  pageCount,
  onPageChange,
  label,
  summary,
}: PaginationProps) {
  if (pageCount <= 1) {
    return summary ? (
      <p className="text-sm text-(--text-secondary)" role="status">
        {summary}
      </p>
    ) : null;
  }

  return (
    <nav
      aria-label={label}
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      {summary ? (
        <p className="text-sm text-(--text-secondary)" role="status">
          {summary}
        </p>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft aria-hidden className="size-4" />
          Previous
        </Button>
        <span className="px-1 font-stat text-sm text-(--text-secondary)">
          {page} / {pageCount}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight aria-hidden className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
