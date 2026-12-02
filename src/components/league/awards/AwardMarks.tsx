import type { JSX } from "react";
import type { ManagerAwardKind } from "../../../../shared/api/managerAwards";
import { cn } from "../../../lib/cn";
import { PinWell } from "../pins/PinWell";
import { pinIconClass, type PinSize } from "../pins/pinClasses";

const awardTone: Record<ManagerAwardKind, "champion" | "runnerUp" | "scoringTitle"> = {
  champion: "champion",
  runnerUp: "runnerUp",
  scoringTitle: "scoringTitle",
};

export function AwardMark({
  kind,
  size = "lg",
  bare = false,
}: {
  kind: ManagerAwardKind;
  size?: PinSize;
  bare?: boolean;
}) {
  const Mark = marks[kind];
  if (bare) {
    return <Mark aria-hidden className="size-4 shrink-0 opacity-90" />;
  }
  return (
    <PinWell tone={awardTone[kind]} size={size}>
      <Mark aria-hidden className={cn("shrink-0", pinIconClass[size])} />
    </PinWell>
  );
}

type MarkProps = { className?: string; "aria-hidden"?: boolean };

const marks: Record<ManagerAwardKind, (props: MarkProps) => JSX.Element> = {
  champion: ChampionMark,
  runnerUp: RunnerUpMark,
  scoringTitle: ScoringTitleMark,
};

function ChampionMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M8.4 4.2H6.15c-.8 0-1.38.74-1.2 1.52.35 1.52 1.42 2.78 3.12 3.32l.5-1.62c-.78-.25-1.35-.88-1.52-1.55H8.4V4.2Z" />
      <path d="M15.6 4.2h2.25c.8 0 1.38.74 1.2 1.52-.35 1.52-1.42 2.78-3.12 3.32l-.5-1.62c.78-.25 1.35-.88 1.52-1.55H15.6V4.2Z" />
      <path d="M8.4 3.35h7.2v2.2c0 2.42-1.5 4.35-3.6 4.35s-3.6-1.93-3.6-4.35v-2.2Z" />
      <path d="M11.15 11.7h1.7v3.15h-1.7Z" />
      <path d="M9.2 14.85h5.6v1.25H9.2Z" />
      <path d="M8.15 16.1h7.7v1.7c0 .4-.32.72-.72.72H8.87a.72.72 0 0 1-.72-.72v-1.7Z" />
    </svg>
  );
}

function RunnerUpMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M8.05 2.15 12 6.55l3.95-4.4 2.35 3.15L12 9.4 5.7 5.3 8.05 2.15Z" />
      <path d="M12 9.85a6.2 6.2 0 1 1 0 12.4 6.2 6.2 0 0 1 0-12.4Z" />
      <path
        d="M10.05 13.35c.22-.88 1.02-1.48 2.15-1.48 1.28 0 2.2.68 2.2 1.72 0 .78-.45 1.28-1.48 1.95l-1.48.95v.1h3.22v1.48h-5.2v-1.22l2.2-1.42c.68-.45 1-.7 1-1.15 0-.4-.32-.68-.8-.68-.52 0-.9.3-1.02.8l-1.79-.37Z"
        fill="#0b0f16"
      />
    </svg>
  );
}

function ScoringTitleMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <rect x="3.2" y="13.8" width="4.8" height="7" rx="1.1" />
      <rect x="9.6" y="9.2" width="4.8" height="11.6" rx="1.1" />
      <rect x="16" y="4.2" width="4.8" height="16.6" rx="1.1" />
    </svg>
  );
}
