import { Link } from "react-router";
import type { AssembledSeasonSummary } from "../../../shared/api/history";
import type {
  DirectoryManagerCard,
  OverviewSeasonResult,
} from "../../../shared/api/overview";
import { formatLeagueStatus } from "../../../shared/sleeper/display";
import { cn } from "../../lib/cn";
import { AwardMark } from "./awards/AwardMarks";
import { ManagerAvatar } from "./ManagerAvatar";

export function SeasonTimelineCard({
  season,
  leagueId,
  showLeagueName,
  playoffTeamsVary,
  result,
  managers,
  first = false,
  last = false,
}: {
  season: AssembledSeasonSummary;
  leagueId: string;
  showLeagueName: boolean;
  playoffTeamsVary: boolean;
  result: OverviewSeasonResult | undefined;
  managers: DirectoryManagerCard[];
  first?: boolean;
  last?: boolean;
}) {
  const live = season.status === "in_season";
  const year = season.season ?? "—";
  const status = formatLeagueStatus(season.status);
  const href = season.season ? `/leagues/${leagueId}/seasons/${season.season}` : null;
  const champion = live ? null : championView(result, managers);
  const playoffLine =
    !live && playoffTeamsVary && season.playoffTeams != null
      ? `${season.playoffTeams} playoff teams`
      : null;
  const leagueName = !live && showLeagueName && season.name ? season.name : null;

  const rowClass = cn(
    "grid grid-cols-[84px_minmax(0,1fr)_10px] items-center gap-x-4 py-5 text-(--text-primary) min-[900px]:grid-cols-[96px_minmax(0,1fr)_10px] min-[900px]:gap-x-6 min-[900px]:py-5.5",
    first ? "border-t border-[#243141]" : "border-t border-[#1c2633]",
    last && "border-b border-[#1c2633]",
    href &&
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)",
  );

  const body = (
    <>
      <span
        className={cn(
          "font-display text-[30px] leading-none font-bold tracking-[-0.04em] tabular-nums min-[900px]:text-[34px]",
          live ? "text-(--accent)" : "text-(--text-primary)",
        )}
      >
        {year}
      </span>
      <span className="flex min-w-0 flex-col gap-1.5 min-[900px]:grid min-[900px]:grid-cols-[minmax(0,1fr)_200px] min-[900px]:items-center min-[900px]:gap-x-4">
        <span className="flex min-w-0 flex-col gap-1.5">
          {status ? (
            <span
              className={cn(
                "font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] font-medium tracking-[0.12em] uppercase",
                live ? "text-(--accent)" : "text-(--text-secondary)",
              )}
            >
              {status}
            </span>
          ) : null}
          {leagueName ? (
            <span className="truncate text-sm text-(--text-secondary)">{leagueName}</span>
          ) : null}
          {playoffLine ? (
            <span className="text-[13px] leading-[1.3] text-[#76879b]">
              {playoffLine}
            </span>
          ) : null}
        </span>
        {champion ? <Champion champion={champion} /> : null}
      </span>
      <span
        aria-hidden
        className="size-2 rotate-45 justify-self-center border-t-[1.5px] border-r-[1.5px] border-[#76879b] opacity-70"
      />
    </>
  );

  if (!href) return <div className={rowClass}>{body}</div>;

  return (
    <Link to={href} aria-label={`Open ${year} season`} className={rowClass}>
      {body}
    </Link>
  );
}

function Champion({ champion }: { champion: ChampionView }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <ManagerAvatar
        size="xs"
        url={champion.avatarUrl}
        displayName={champion.displayName}
        username={champion.username}
        className="size-8! bg-transparent! ring-[#243141] sm:size-8!"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 truncate text-[15px] leading-[1.3] font-semibold text-(--text-primary)">
            {champion.name}
          </span>
          <span
            className="inline-flex shrink-0 text-[#c9a046]"
            title="Champion"
            aria-label="Champion"
          >
            <AwardMark kind="champion" bare />
          </span>
        </span>
        {champion.runnerUpName ? (
          <span className="truncate text-[13px] leading-[1.3] text-[#76879b]">
            over {champion.runnerUpName}
          </span>
        ) : null}
      </span>
    </span>
  );
}

type ChampionView = {
  name: string;
  runnerUpName: string | null;
  avatarUrl: string | null;
  displayName: string | null;
  username: string | null;
};

function championView(
  result: OverviewSeasonResult | undefined,
  managers: DirectoryManagerCard[],
): ChampionView | null {
  const name = result?.championName;
  if (!name) return null;
  const manager =
    managers.find((entry) => entry.displayName === name) ??
    managers.find((entry) => entry.username === name);
  return {
    name,
    runnerUpName: result?.runnerUpName ?? null,
    avatarUrl: manager?.avatarUrl ?? null,
    displayName: manager?.displayName ?? name,
    username: manager?.username ?? null,
  };
}
