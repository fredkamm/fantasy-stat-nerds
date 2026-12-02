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
    <section className="mb-9 last:mb-0">
      <div className="mb-1 flex items-baseline justify-between">
        <h2 className="font-display text-[22px] font-bold tracking-[-0.02em] text-(--text-primary) min-[900px]:text-2xl">
          {title}
        </h2>
        <span className="text-[13px] text-[#76879b]">{count}</span>
      </div>
      {count === 0 ? (
        <p className="text-sm text-(--text-secondary)">{empty}</p>
      ) : (
        children
      )}
    </section>
  );
}
