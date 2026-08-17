import type { ManagerAward } from "../../../shared/api/managerAwards";
import { cn } from "../../lib/cn";
import { ManagerAwardBadges } from "./awards/ManagerAwardBadges";
import { ManagerIdentityBadges } from "./pins/ManagerIdentityBadges";
import type { PinSize } from "./pins/PinWell";

export function ManagerPinStrip({
  awards = [],
  seasons,
  coOwnerSeasons,
  size = "lg",
  className,
}: {
  awards?: ManagerAward[];
  seasons: string[];
  coOwnerSeasons?: string[];
  size?: PinSize;
  className?: string;
}) {
  if (awards.length === 0 && seasons.length === 0 && (coOwnerSeasons?.length ?? 0) === 0) {
    return null;
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5", className)}>
      <ManagerAwardBadges awards={awards} size={size} className="contents" />
      <ManagerIdentityBadges
        seasons={seasons}
        coOwnerSeasons={coOwnerSeasons}
        size={size}
        className="contents"
      />
    </div>
  );
}
