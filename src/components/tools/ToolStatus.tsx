import { Check } from "lucide-react";
import type { ReactNode } from "react";

export function AttentionCount({ count }: { count: number }) {
  return (
    <span className="inline-flex size-6 items-center justify-center rounded-full bg-(--warning) text-xs font-bold text-(--background)">
      {count}
    </span>
  );
}

export function SideStatus({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-(--text-secondary)">
      {label}
      <span className="size-2 rounded-full bg-(--accent)" aria-hidden />
    </span>
  );
}

export function AllSetMark() {
  return <Check aria-hidden className="size-4 text-(--accent)" />;
}

export function ToolEmpty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="space-y-4">
      <div className="flex size-12 items-center justify-center rounded-lg bg-(--surface-elevated) text-(--text-secondary)">
        <Check aria-hidden className="size-5" />
      </div>
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          {title}
        </h1>
        <p className="mt-1 text-sm text-(--text-secondary)">{detail}</p>
      </div>
    </div>
  );
}

export function CheckedHero({ children }: { children?: ReactNode }) {
  return (
    <div className="mb-3 flex size-12 items-center justify-center rounded-lg bg-(--accent-soft) text-(--accent)">
      {children ?? <Check aria-hidden className="size-5" />}
    </div>
  );
}

export function WeekLabel({ week }: { week: number }) {
  return (
    <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
      Week {week}
    </p>
  );
}
