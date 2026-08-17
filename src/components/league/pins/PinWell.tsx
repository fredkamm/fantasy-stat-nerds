import type { ReactNode } from "react";
import { cn } from "../../../lib/cn";

export type PinSize = "xs" | "sm" | "md" | "lg";

export type PinTone = "champion" | "runnerUp" | "scoringTitle";

const wellClass: Record<PinSize, string> = {
  xs: "size-6",
  sm: "size-7 max-narrow:size-6",
  md: "size-8",
  lg: "size-9",
};

const wellTone: Record<PinTone, string> = {
  champion: "bg-(--warning-soft) text-(--warning) ring-1 ring-(--warning)/30",
  runnerUp: "bg-[#2c394a] text-[#e8eef5] ring-1 ring-[#9aa8b8]/45",
  scoringTitle: "bg-(--accent-soft) text-(--accent) ring-1 ring-(--accent)/30",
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
