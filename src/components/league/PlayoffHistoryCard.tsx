import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { PlayoffLeaderboardRow } from "../../../shared/api/seasons";
import { buildManagerAwards } from "../../../shared/domain/managerAwards";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";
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
  const winPct =
    !blank && row.sampleMet ? formatWholePct(row.playoffWinningPercentage) : "—";
  const smallSample = !row.sampleMet && row.playoffGames > 0;
  const awards = awardsForPlayoffCard(row, card);

  return (
    <article className="group relative min-w-0 px-3 py-2.5 transition hover:bg-(--surface-elevated) sm:px-4 sm:py-3">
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

      <ManagerStatRail
        className="mt-2"
        items={[
          {
            label: "App%",
            value: blank
              ? "—"
              : `${formatWholePct(row.playoffAppearancePercentage)} · ${row.playoffAppearances}`,
          },
          { label: "Games", value: blank ? "—" : row.playoffGames },
          {
            label: "Record",
            value: formatRecord(row.playoffWins, row.playoffLosses, row.playoffTies),
          },
          { label: "Win%", value: winPct },
        ]}
      />

      {smallSample ? (
        <div className="mt-2">
          <Badge tone="neutral">Small sample</Badge>
        </div>
      ) : null}

      {managerId ? (
        <Link
          to={`/leagues/${leagueId}/managers/${managerId}`}
          className="absolute inset-0 z-0"
          aria-label={`Open ${title} profile`}
        />
      ) : null}
    </article>
  );
}

function formatWholePct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 100)}%`;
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
