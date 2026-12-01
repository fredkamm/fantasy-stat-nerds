import { useMemo, useState } from "react";
import type {
  ChampionPreview,
  LeagueOverviewResponse,
  RecordPreview,
} from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { cn } from "../../lib/cn";
import { ManagerName } from "./ManagerName";
import {
  OverviewLeaderboardBoard,
  type OverviewBoardSpec,
} from "./OverviewLeaderboardBoard";
import {
  finishRows,
  highScoreRows,
  seasonScoringRows,
  winsRows,
} from "./overviewBoardRows";

type LeaderboardCategory = "titles" | "wins" | "scoring" | "playoffs";

const CATEGORY_OPTIONS: Array<{ value: LeaderboardCategory; label: string }> = [
  { value: "titles", label: "Titles" },
  { value: "wins", label: "Wins" },
  { value: "scoring", label: "Scoring" },
  { value: "playoffs", label: "Playoffs" },
];

export function LeagueOverviewContent({
  overview,
  leagueId,
}: {
  overview: LeagueOverviewResponse;
  leagueId: string;
}) {
  const [category, setCategory] = useState<LeaderboardCategory>("titles");
  const boardsByCategory = useMemo(() => buildCategoryBoards(overview), [overview]);
  const categoryBoards = boardsByCategory[category];
  const runnerUpLeader = overview.leaderboards.runnerUps.find((entry) => entry.value > 0);
  const titlesCloser =
    category === "titles" && runnerUpLeader
      ? {
          label: "Second place",
          detail: `${managerLabel(runnerUpLeader)} · ${runnerUpLeader.value}`,
        }
      : null;

  return (
    <div>
      <ChampionBanner overview={overview} leagueId={leagueId} />
      <section className="pt-10 min-[900px]:pt-12">
        <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-(--text-primary)">
          Leaderboards
        </h2>
        <div
          className="mt-3.5 flex gap-6 border-b border-[#243141]"
          role="tablist"
          aria-label="Leaderboard category"
        >
          {CATEGORY_OPTIONS.map((option) => {
            const selected = category === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={selected}
                className={cn(
                  "-mb-px inline-flex h-11 items-center border-b-2 text-[15px] font-semibold",
                  selected
                    ? "border-[#45c7b8] text-(--text-primary)"
                    : "border-transparent text-(--text-secondary)",
                )}
                onClick={() => setCategory(option.value)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {categoryBoards.length > 0 ? (
          <OverviewLeaderboardBoard
            boards={categoryBoards}
            leagueId={leagueId}
            closer={titlesCloser}
          />
        ) : null}
      </section>
    </div>
  );
}

function ChampionBanner({
  overview,
  leagueId,
}: {
  overview: LeagueOverviewResponse;
  leagueId: string;
}) {
  const champion = overview.latestChampion;
  const runnerUp = overview.latestRunnerUp;
  if (!champion) {
    return (
      <p className="champion-hall text-center text-sm text-(--text-secondary)">
        No champ on record yet.
      </p>
    );
  }

  const season = champion.season;
  const subtitle = championSubtitle(overview, champion);
  const runnerUpCount = runnerUp?.managerId
    ? runnerUpFinishesFor(overview, runnerUp.managerId)
    : 0;

  return (
    <section className="champion-hall">
      <div className="champion-beam" />
      <div className="champion-banner">
        <div className="champion-pennant">
          <div className="champion-trim" />
          {season ? (
            <div className="font-mono text-[11px] tracking-[0.22em] text-(--text-secondary)">
              {season} CHAMPION
            </div>
          ) : null}
          {season ? (
            <div className="font-display mt-2 text-[64px] leading-none font-bold tracking-[-0.04em] text-[#f2c14e] min-[900px]:text-[84px]">
              {season}
            </div>
          ) : null}
          <div className="font-display mt-3.5 text-2xl font-bold tracking-[-0.02em] text-(--text-primary) min-[900px]:text-[30px]">
            {champion.managerId ? (
              <ManagerName
                leagueId={leagueId}
                managerId={champion.managerId}
                displayName={champion.displayName}
                username={champion.username}
              />
            ) : (
              managerLabel(champion)
            )}
          </div>
          {subtitle ? (
            <p className="mt-1.5 text-[13.5px] text-(--text-secondary)">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {runnerUp ? (
        <p className="mt-4 text-center text-[14.5px] text-(--text-secondary)">
          Runner-up{" "}
          <span className="font-semibold text-(--text-primary)">
            {runnerUp.managerId ? (
              <ManagerName
                leagueId={leagueId}
                managerId={runnerUp.managerId}
                displayName={runnerUp.displayName}
                username={runnerUp.username}
              />
            ) : (
              managerLabel(runnerUp)
            )}
          </span>
          {runnerUpCount > 0 ? ` · ${runnerUpCount}x runner-up` : ""}
        </p>
      ) : null}
    </section>
  );
}

function championSubtitle(
  overview: LeagueOverviewResponse,
  champion: ChampionPreview,
): string | null {
  const parts: string[] = [];
  if (champion.managerId) {
    const titles = titlesFor(overview, champion.managerId);
    if (titles > 0) parts.push(countLabel(titles, "title"));
    const record = careerRecordFor(overview, champion.managerId);
    if (record) parts.push(record);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

function careerRecordFor(
  overview: LeagueOverviewResponse,
  managerId: string,
): string | null {
  const manager = overview.managers.find((entry) => entry.managerId === managerId);
  if (!manager) return null;
  return recordText(manager.careerRecord);
}

function recordText(record: RecordPreview): string | null {
  const text = formatRecord(record);
  return text === "—" ? null : text;
}

function buildCategoryBoards(
  overview: LeagueOverviewResponse,
): Record<LeaderboardCategory, OverviewBoardSpec[]> {
  const titles: OverviewBoardSpec[] = [
    {
      id: "championships",
      title: "Championships",
      empty: "No titles yet.",
      rows: finishRows(overview.leaderboards.championships),
      valueNoun: "title",
    },
  ];

  const wins: OverviewBoardSpec[] = [
    {
      id: "careerWins",
      title: "H2H wins",
      empty: "No wins yet.",
      rows: winsRows(overview.leaderboards.careerWins, (entry) =>
        countLabel(entry.seasons, "season"),
      ),
    },
  ];
  if (overview.leagueMedianEnabled) {
    wins.push({
      id: "medianWins",
      title: "Median wins",
      empty: "No median wins yet.",
      rows: winsRows(overview.leaderboards.medianWins, (entry) =>
        countLabel(entry.seasons, "median season"),
      ),
    });
  }

  const scoring: OverviewBoardSpec[] = [
    {
      id: "highestScores",
      title: "Highest scores",
      empty: "No scored games yet.",
      rows: highScoreRows(overview.leaderboards.highestScores),
    },
    {
      id: "seasonScoring",
      title: "Avg points per season",
      empty: "No season scoring yet.",
      rows: seasonScoringRows(overview.leaderboards.seasonScoring),
    },
  ];

  const playoffs: OverviewBoardSpec[] = [
    {
      id: "playoffWins",
      title: "Playoff wins",
      empty: "No playoff wins yet.",
      rows: winsRows(overview.leaderboards.playoffWins, (entry) =>
        countLabel(entry.playoffAppearances, "appearance"),
      ),
    },
    {
      id: "playoffLosses",
      title: "Playoff losses",
      empty: "No playoff losses yet.",
      rows: winsRows(overview.leaderboards.playoffLosses, (entry) =>
        countLabel(entry.playoffAppearances, "appearance"),
      ),
    },
  ];

  return { titles, wins, scoring, playoffs };
}

function titlesFor(overview: LeagueOverviewResponse, managerId: string): number {
  return (
    overview.leaderboards.championships.find((entry) => entry.managerId === managerId)
      ?.championships ?? 0
  );
}

function runnerUpFinishesFor(
  overview: LeagueOverviewResponse,
  managerId: string,
): number {
  return (
    overview.leaderboards.runnerUps.find((entry) => entry.managerId === managerId)
      ?.runnerUpFinishes ?? 0
  );
}
