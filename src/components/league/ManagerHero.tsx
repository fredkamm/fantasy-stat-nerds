import type { ManagerAward } from "../../../shared/api/managerAwards";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatManagerTenure } from "../../lib/format/seasons";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerAwardBadges } from "./awards/ManagerAwardBadges";
import { MembershipStatusIcon } from "./MembershipStatusIcon";

export function ManagerHero({
  displayName,
  username,
  teamName,
  managerId,
  avatarUrl,
  membershipStatus,
  awards,
  seasonsParticipated,
}: {
  displayName: string | null;
  username: string | null;
  teamName: string | null;
  managerId: string;
  avatarUrl: string | null;
  membershipStatus: "current" | "former" | "unresolved";
  awards: ManagerAward[];
  seasonsParticipated: string[];
}) {
  const identity = { displayName, username, teamName, managerId };
  const title = managerTitle(identity);
  const subtitle = managerSubtitle(identity);
  const tenure = formatManagerTenure(seasonsParticipated, undefined);

  return (
    <header className="flex min-w-0 items-center gap-3 sm:gap-4">
      <ManagerAvatar
        url={avatarUrl}
        displayName={displayName}
        username={username}
        size="lg"
      />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="font-display min-w-0 truncate text-2xl font-semibold tracking-tight text-(--text-primary) sm:text-3xl">
            {title}
          </h2>
          <MembershipStatusIcon status={membershipStatus} size="md" />
        </div>
        {subtitle ? (
          <p className="truncate text-sm text-(--text-secondary)">{subtitle}</p>
        ) : null}
        {tenure ? (
          <p className="truncate text-sm text-(--text-secondary)">{tenure}</p>
        ) : null}
        {awards.length > 0 ? (
          <ManagerAwardBadges awards={awards} size="lg" className="mt-2" />
        ) : null}
      </div>
    </header>
  );
}
