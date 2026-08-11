import type { ReactNode } from "react";

type ResponsiveTableProps = {
  caption: string;
  children: ReactNode;
};

export function ResponsiveTable({ caption, children }: ResponsiveTableProps) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-(--border) bg-(--surface)">
      <table className="min-w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
