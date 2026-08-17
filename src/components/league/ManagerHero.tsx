import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerPinStrip } from "./ManagerPinStrip";
import { MembershipStatusIcon } from "./MembershipStatusIcon";
import type { ManagerAward } from "../../../shared/api/managerAwards";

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

  return (
    <header className="space-y-3">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
        <div className="flex min-w-0 grow basis-52 items-center gap-3 sm:gap-4">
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
          </div>
        </div>
        <ManagerPinStrip
          awards={awards}
          seasons={seasonsParticipated}
          size="lg"
          className="w-max max-w-full shrink-0"
        />
      </div>
    </header>
  );
}
