import type { ReactNode } from "react";
import { useId } from "react";

type TooltipProps = {
  content: string;
  children: ReactNode;
};

export function Tooltip({ content, children }: TooltipProps) {
  const id = useId();

  return (
    <span className="group relative inline-flex">
      <span aria-describedby={id}>{children}</span>
      <span
        role="tooltip"
        id={id}
        className="shadow-soft pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-max max-w-xs -translate-x-1/2 rounded-sm border border-(--border) bg-(--surface-elevated) px-2 py-1 text-xs text-(--text-primary) group-focus-within:block group-hover:block"
      >
        {content}
      </span>
    </span>
  );
}
