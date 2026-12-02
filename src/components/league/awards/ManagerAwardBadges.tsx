import type { ManagerAward } from "../../../../shared/api/managerAwards";
import { cn } from "../../../lib/cn";
import { MANAGER_AWARD_NAME, managerAwardLabel } from "../../../lib/format/managerAwards";
import type { PinSize } from "../pins/PinWell";
import { AwardMark } from "./AwardMarks";

const countClass: Record<ManagerAward["kind"], string> = {
  champion: "text-(--warning)",
  runnerUp: "text-[#dbe4ee]",
  scoringTitle: "text-(--accent)",
};

const compactColor: Record<ManagerAward["kind"], string> = {
  champion: "text-[#c9a046]",
  runnerUp: "text-[#8a9aab]",
  scoringTitle: "text-[#3aa89c]",
};

export function ManagerAwardBadges({
  awards,
  size = "lg",
  variant = "labeled",
  className,
}: {
  awards: ManagerAward[];
  size?: PinSize;
  variant?: "labeled" | "compact";
  className?: string;
}) {
  if (awards.length === 0) return null;

  return (
    <ul
      className={cn(
        "flex list-none items-center",
        variant === "compact"
          ? "flex-row justify-end gap-2 min-[900px]:gap-2.5"
          : size === "lg"
            ? "flex-wrap gap-x-3 gap-y-1.5"
            : "flex-wrap gap-x-2 gap-y-0.5",
        className,
      )}
      aria-label="League awards"
    >
      {awards.map((award) => (
        <li key={award.kind} className="shrink-0">
          <AwardCluster award={award} size={size} variant={variant} />
        </li>
      ))}
    </ul>
  );
}

function AwardCluster({
  award,
  size,
  variant,
}: {
  award: ManagerAward;
  size: PinSize;
  variant: "labeled" | "compact";
}) {
  const label = managerAwardLabel(award);

  if (variant === "compact") {
    return (
      <span
        className={cn("inline-flex items-center gap-0.75", compactColor[award.kind])}
        title={label}
        aria-label={label}
      >
        <AwardMark kind={award.kind} bare />
        {award.count > 1 ? (
          <span className="font-['JetBrains_Mono',ui-monospace,monospace] text-xs leading-none font-medium tracking-[-0.02em]">
            ×{award.count}
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5" title={label} aria-label={label}>
      <AwardMark kind={award.kind} size={size} />
      <span
        aria-hidden
        className={cn(
          "leading-none font-medium whitespace-nowrap",
          size === "lg" ? "text-sm" : "max-narrow:text-[11px] text-xs",
          countClass[award.kind],
        )}
      >
        {MANAGER_AWARD_NAME[award.kind]}
      </span>
      {award.count > 1 ? (
        <span
          className={cn(
            "font-stat leading-none font-semibold",
            size === "lg" ? "text-sm" : "max-narrow:text-[11px] text-xs",
            countClass[award.kind],
          )}
        >
          ×{award.count}
        </span>
      ) : null}
    </span>
  );
}
