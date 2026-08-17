import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { PlayoffLeaderboardRow } from "../../../shared/api/seasons";
import { buildManagerAwards } from "../../../shared/domain/managerAwards";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatPct, formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { interactiveCardClassName } from "../ui/interactiveCard";
import { ManagerCardHeader } from "./ManagerCardHeader";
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
  const smallSample = !row.sampleMet && row.playoffGames > 0;
  const awards = awardsForPlayoffCard(row, card);

  return (
    <Card as="article" padded={false} className={interactiveCardClassName}>
      <ManagerCardHeader
        rank={rank}
        avatarUrl={card?.avatarUrl}
        displayName={row.manager.displayName}
        username={row.manager.username}
        title={title}
        subtitle={subtitle}
        awards={awards}
        membershipStatus={card?.membershipStatus}
        seasons={card?.seasons}
        coOwnerSeasons={card?.coOwnerSeasons}
        trailing={managerId ? undefined : null}
      />

      {smallSample ? (
        <div className="mt-2">
          <Badge tone="neutral">Small sample</Badge>
        </div>
      ) : null}

      <ManagerStatRail
        className="mt-3"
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

      {managerId ? (
        <Link
          to={`/leagues/${leagueId}/managers/${managerId}`}
          className="absolute inset-0 z-0 rounded-lg"
          aria-label={`Open ${title} profile`}
        />
      ) : null}
    </Card>
  );
}

function awardsForPlayoffCard(
  row: PlayoffLeaderboardRow,
  card: DirectoryManagerCard | undefined,
) {
  const fromCard = (card?.awards ?? []).filter((award) => award.kind !== "scoringTitle");
  if (fromCard.length > 0) return fromCard;
  return buildManagerAwards({
    championships: row.championships,
    championshipSeasons: [],
    runnerUpFinishes: row.runnerUpFinishes,
    runnerUpSeasons: [],
    scoringTitles: 0,
    scoringTitleSeasons: [],
  });
}
