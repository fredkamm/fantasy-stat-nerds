import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { PlayoffLeaderboardRow } from "../../../shared/api/seasons";
import { countLabel } from "../../lib/format/count";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatPct, formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ManagerCardHeader, managerCardClassName } from "./ManagerCardHeader";
import { ManagerStatRail } from "./ManagerStatRail";

export function PlayoffHistoryCard({
  leagueId,
  rank,
  row,
  card,
}: {
  leagueId: string;
  rank?: number;
  row: PlayoffLeaderboardRow;
  card: DirectoryManagerCard | undefined;
}) {
  const title = managerTitle(row.manager);
  const subtitle = managerSubtitle({
    ...row.manager,
    teamName: card?.teamName ?? row.manager.teamName,
  });
  const managerId = row.manager.managerId;
  const blank =
    row.playoffGames === 0 && row.championships === 0 && row.runnerUpFinishes === 0;
  const winPct = !blank && row.sampleMet ? formatPct(row.playoffWinningPercentage) : "—";

  return (
    <Card as="article" className={managerCardClassName}>
      <ManagerCardHeader
        rank={rank}
        avatarUrl={card?.avatarUrl}
        displayName={row.manager.displayName}
        username={row.manager.username}
        title={title}
        subtitle={subtitle}
        trailing={managerId ? undefined : null}
      />

      <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-0.5 scrollbar-none">
        {card ? (
          <Badge tone={card.membershipStatus === "current" ? "success" : "neutral"}>
            {card.membershipStatus === "current" ? "Current" : "Alumni"}
          </Badge>
        ) : null}
        {row.championships > 0 ? (
          <Badge tone="warning">{countLabel(row.championships, "title")}</Badge>
        ) : null}
        {row.runnerUpFinishes > 0 ? (
          <Badge tone="neutral">{countLabel(row.runnerUpFinishes, "second")}</Badge>
        ) : null}
        {!row.sampleMet && row.playoffGames > 0 ? (
          <Badge tone="neutral">Small sample</Badge>
        ) : null}
      </div>

      <div className="mt-3">
        <ManagerStatRail
          items={[
            {
              label: "App%",
              value: blank
                ? "—"
                : `${formatPct(row.playoffAppearancePercentage)} (${row.playoffAppearances})`,
            },
            { label: "Games", value: blank ? "—" : row.playoffGames },
            {
              label: "Record",
              value: formatRecord(row.playoffWins, row.playoffLosses, row.playoffTies),
            },
            { label: "Win%", value: winPct },
          ]}
        />
      </div>

      {managerId ? (
        <Link
          to={`/leagues/${leagueId}/managers/${managerId}`}
          className="absolute inset-0 rounded-lg"
          aria-label={`Open ${title} profile`}
        />
      ) : null}
    </Card>
  );
}
