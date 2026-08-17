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

export function ManagerAwardBadges({
  awards,
  size = "lg",
  className,
}: {
  awards: ManagerAward[];
  size?: PinSize;
  className?: string;
}) {
  if (awards.length === 0) return null;

  return (
    <ul
      className={cn(
        "flex list-none flex-wrap items-center",
        size === "lg" ? "gap-x-3 gap-y-1.5" : "gap-x-2.5 gap-y-1",
        size === "lg"
          ? null
          : "max-narrow:flex-nowrap max-narrow:gap-x-1.5 max-narrow:overlay-scroll-x",
        className,
      )}
      aria-label="League awards"
    >
      {awards.map((award) => (
        <li key={award.kind} className="shrink-0">
          <AwardCluster award={award} size={size} />
        </li>
      ))}
    </ul>
  );
}

function AwardCluster({
  award,
  size,
}: {
  award: ManagerAward;
  size: PinSize;
}) {
  const label = managerAwardLabel(award);

  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={label}
      aria-label={label}
    >
      <AwardMark kind={award.kind} size={size} />
      <span
        aria-hidden
        className={cn(
          "font-medium leading-none whitespace-nowrap",
          size === "lg" ? "text-sm" : "text-xs max-narrow:text-[11px]",
          countClass[award.kind],
        )}
      >
        {MANAGER_AWARD_NAME[award.kind]}
      </span>
      {award.count > 1 ? (
        <span
          className={cn(
            "font-stat font-semibold leading-none",
            size === "lg" ? "text-sm" : "text-xs max-narrow:text-[11px]",
            countClass[award.kind],
          )}
        >
          ×{award.count}
        </span>
      ) : null}
    </span>
  );
}
