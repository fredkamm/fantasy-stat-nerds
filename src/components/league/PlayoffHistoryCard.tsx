import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { PlayoffLeaderboardRow } from "../../../shared/api/seasons";
import { buildManagerAwards } from "../../../shared/domain/managerAwards";
import { cn } from "../../lib/cn";
import { countLabel } from "../../lib/format/count";
import { managerTitle } from "../../lib/format/managerIdentity";
import { formatRecord } from "../../lib/format/record";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerAwardBadges } from "./awards/ManagerAwardBadges";

export function PlayoffHistoryCard({
  leagueId,
  rank,
  row,
  card,
  first = false,
  lead = false,
}: {
  leagueId: string;
  rank?: number;
  row: PlayoffLeaderboardRow;
  card: DirectoryManagerCard | undefined;
  first?: boolean;
  /** Strictly the highest playoff win rate on the page. Ties share it. */
  lead?: boolean;
}) {
  const title = managerTitle(row.manager);
  const managerId = row.manager.managerId;
  const tenure = card ? tenureLine(card.seasons) : null;
  const awards = awardsForPlayoffCard(row, card);
  const noGames = row.playoffGames === 0 || row.playoffWinningPercentage == null;
  const isZero = !noGames && row.playoffWinningPercentage === 0;
  const winPct = noGames ? "—" : formatWholePct(row.playoffWinningPercentage);
  const smallSample = !row.sampleMet && row.playoffGames > 0;

  const body = (
    <>
      {rank != null ? (
        <span
          className={cn(
            "font-display col-start-1 row-start-1 mt-2 text-right text-[15px] leading-none font-bold tracking-[-0.02em]",
            rank === 1 ? "text-[#f2c14e]" : "text-[#76879b]",
          )}
        >
          {rank}
        </span>
      ) : null}
      <ManagerAvatar
        url={card?.avatarUrl}
        displayName={row.manager.displayName}
        username={row.manager.username}
        size="sm"
        className={cn(
          "col-start-2 row-start-1 mt-0.5 size-10! bg-transparent! ring-[#243141] sm:size-10!",
          tenure && "row-span-2",
        )}
      />
      <span className="font-display col-start-3 row-start-1 block min-w-0 truncate text-[17px] font-semibold tracking-[-0.02em] text-(--text-primary)">
        {title}
      </span>
      {tenure ? (
        <span className="col-start-3 row-start-2 mt-0.75 block min-w-0 truncate text-sm text-(--text-secondary)">
          {tenure}
        </span>
      ) : null}
      <span className="col-start-3 row-start-3 mt-2.5 flex flex-col gap-1 text-sm leading-[1.45] min-[900px]:flex-row min-[900px]:flex-nowrap min-[900px]:items-baseline min-[900px]:gap-0 min-[900px]:whitespace-nowrap">
        <span className="whitespace-nowrap">
          <b className="font-display pr-1 text-[15px] font-semibold tracking-[-0.02em] text-(--text-primary)">
            {row.playoffAppearances}
          </b>
          <span className="text-[13px] text-[#76879b]">
            {row.playoffAppearances === 1 ? "appearance" : "appearances"}
          </span>
        </span>
        <span className="whitespace-nowrap">
          <span className="hidden px-1.5 text-[#4a5a6c] min-[900px]:inline" aria-hidden>
            ·
          </span>
          <b className="font-display pr-1 text-[15px] font-semibold tracking-[-0.02em] text-(--text-primary)">
            {formatRecord(row.playoffWins, row.playoffLosses, row.playoffTies)}
          </b>
          <span className="text-[13px] text-[#76879b]">record</span>
        </span>
      </span>
      <span
        className={cn(
          "col-start-4 row-span-3 row-start-1 flex min-w-20 flex-col items-end min-[900px]:min-w-24",
          awards.length === 0 && "pt-5.5",
        )}
      >
        {awards.length > 0 ? (
          <ManagerAwardBadges awards={awards} variant="compact" className="mt-0.75" />
        ) : null}
        <span className="mt-1.5 w-20 text-right min-[900px]:mt-2 min-[900px]:w-24">
          <b
            className={cn(
              "font-display block text-[28px] leading-none tracking-[-0.04em] tabular-nums min-[900px]:text-[34px]",
              isZero ? "font-semibold text-[#76879b]" : "font-bold",
              lead && !isZero && !noGames
                ? "text-(--accent)"
                : !isZero && "text-(--text-primary)",
            )}
          >
            {winPct}
          </b>
          <span className="mt-1 block font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] tracking-[0.12em] text-(--text-secondary) uppercase">
            Win%
          </span>
          {smallSample ? (
            <span className="mt-1.5 block font-['JetBrains_Mono',ui-monospace,monospace] text-[8.5px] tracking-[0.08em] whitespace-nowrap text-[#76879b] uppercase min-[900px]:mt-1.25 min-[900px]:text-[9px] min-[900px]:tracking-widest">
              Small sample
            </span>
          ) : null}
        </span>
      </span>
      {managerId ? (
        <span
          aria-hidden
          className="col-start-5 row-start-1 mt-3.5 size-2 rotate-45 border-t-[1.5px] border-r-[1.5px] border-[#76879b] opacity-70"
        />
      ) : null}
    </>
  );

  const className = cn(
    "grid grid-cols-[1.35rem_40px_minmax(0,1fr)_80px_10px] items-start gap-x-3.5 py-4.5 min-[900px]:grid-cols-[1.35rem_40px_minmax(0,1fr)_96px_10px] min-[900px]:gap-x-4 min-[900px]:py-5",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)",
    first ? "border-t border-[#243141]" : "border-t border-[#1c2633]",
  );

  if (!managerId) {
    return <div className={className}>{body}</div>;
  }

  return (
    <Link
      to={`/leagues/${leagueId}/managers/${managerId}`}
      aria-label={`Open ${title} profile`}
      className={className}
    >
      {body}
    </Link>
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

function tenureLine(seasons: string[]): string | null {
  if (seasons.length === 0) return null;
  const years = [
    ...new Set(
      seasons
        .map((value) => Number.parseInt(value, 10))
        .filter((year) => Number.isFinite(year)),
    ),
  ].sort((a, b) => a - b);
  const label = countLabel(years.length > 0 ? years.length : seasons.length, "season");
  if (years.length === 0) return label;
  const first = years[0]!;
  const last = years[years.length - 1]!;
  return first === last ? `${label} · ${first}` : `${label} · ${first}-${last}`;
}
