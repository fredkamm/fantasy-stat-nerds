import { countLabel } from "../../lib/format/count";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatLeagueAge, formatSeasonSpan } from "../../lib/format/seasons";
import { Badge } from "../ui/Badge";
import { ManagerAvatar } from "./ManagerAvatar";

export function ManagerHero({
  displayName,
  username,
  teamName,
  managerId,
  avatarUrl,
  membershipStatus,
  championships,
  seasonsParticipated,
}: {
  displayName: string | null;
  username: string | null;
  teamName: string | null;
  managerId: string;
  avatarUrl: string | null;
  membershipStatus: "current" | "former" | "unresolved";
  championships: number;
  seasonsParticipated: string[];
}) {
  const identity = { displayName, username, teamName, managerId };
  const title = managerTitle(identity);
  const subtitle = managerSubtitle(identity);
  const isCurrent = membershipStatus === "current";

  return (
    <header className="flex items-start gap-4">
      <ManagerAvatar
        url={avatarUrl}
        displayName={displayName}
        username={username}
        size="lg"
      />
      <div className="min-w-0 flex-1 space-y-2">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary) sm:text-3xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="truncate text-sm text-(--text-secondary)">{subtitle}</p>
        ) : null}
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 scrollbar-none">
          <Badge tone={isCurrent ? "success" : "neutral"}>
            {isCurrent ? "Current" : "Alumni"}
          </Badge>
          {championships > 0 ? (
            <Badge tone="warning">{countLabel(championships, "title")}</Badge>
          ) : null}
          {seasonsParticipated.length > 0 ? (
            <Badge tone="neutral">{formatLeagueAge(seasonsParticipated.length)}</Badge>
          ) : null}
          {seasonsParticipated.length > 0 ? (
            <Badge tone="neutral">{formatSeasonSpan(seasonsParticipated)}</Badge>
          ) : null}
        </div>
      </div>
    </header>
  );
}
