import type { ReactNode } from "react";
import { cn } from "../../../lib/cn";

export type PinSize = "xs" | "sm" | "md" | "lg";

export type PinTone =
  | "champion"
  | "runnerUp"
  | "scoringTitle"
  | "tenure"
  | "coOwner";

const wellClass: Record<PinSize, string> = {
  xs: "size-6",
  sm: "size-7 max-narrow:size-6",
  md: "size-8",
  lg: "size-9",
};

const wellTone: Record<PinTone, string> = {
  champion: "bg-(--warning-soft) text-(--warning) ring-1 ring-(--warning)/30",
  runnerUp: "bg-(--surface-elevated) text-[#d5dde6] ring-1 ring-(--border)",
  scoringTitle: "bg-(--accent-soft) text-(--accent) ring-1 ring-(--accent)/30",
  tenure: "bg-(--info-soft) text-(--info) ring-1 ring-(--info)/30",
  coOwner: "bg-(--surface-elevated) text-(--text-secondary) ring-1 ring-(--border)",
};

export const pinLabelClass: Record<PinTone, string> = {
  champion: "text-(--warning)",
  runnerUp: "text-[#c5d0dc]",
  scoringTitle: "text-(--accent)",
  tenure: "text-(--info)",
  coOwner: "text-(--text-secondary)",
};

export const pinIconClass: Record<PinSize, string> = {
  xs: "size-3.5",
  sm: "size-4 max-narrow:size-3.5",
  md: "size-5",
  lg: "size-6",
};

export function PinWell({
  tone,
  size = "lg",
  children,
  className,
}: {
  tone: PinTone;
  size?: PinSize;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md",
        wellClass[size],
        wellTone[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
