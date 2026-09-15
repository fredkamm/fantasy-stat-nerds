import type { ReactNode } from "react";

export function MembershipSection({
  title,
  count,
  empty,
  children,
}: {
  title: string;
  count: number;
  empty?: string;
  children: ReactNode;
}) {
  if (count === 0 && !empty) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-(--text-primary)">
        {title} ({count})
      </h3>
      {count === 0 ? (
        <p className="text-sm text-(--text-secondary)">{empty}</p>
      ) : (
        children
      )}
    </section>
  );
}
