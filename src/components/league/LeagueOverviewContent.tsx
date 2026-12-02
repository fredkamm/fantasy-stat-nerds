import { useMemo, useState } from "react";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import { managerLabel } from "../../lib/format/managerLabel";
import { cn } from "../../lib/cn";
import { ManagerName } from "./ManagerName";
import {
  OverviewLeaderboardBoard,
  type OverviewBoardSpec,
} from "./OverviewLeaderboardBoard";
import {
  finishRows,
  highScoreRows,
  historyRows,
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
  const [boardIndex, setBoardIndex] = useState(0);
  const boardsByCategory = useMemo(() => buildCategoryBoards(overview), [overview]);
  const categoryBoards = boardsByCategory[category];
  const activeIndex = Math.min(boardIndex, Math.max(0, categoryBoards.length - 1));
  const board = categoryBoards[activeIndex];

  return (
    <div>
      <ChampionBanner overview={overview} leagueId={leagueId} />
      <section className="pt-10 min-[900px]:pt-12">
        <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-(--text-primary)">
          Leaderboards
        </h2>
        <div
          className="mt-3.5 flex gap-[22px] min-[900px]:gap-7"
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
                  "font-display inline-flex h-11 shrink-0 items-center border-b-2 text-[17px] font-semibold tracking-[-0.02em] whitespace-nowrap min-[900px]:text-[20px]",
                  selected
                    ? "border-[#45c7b8] text-(--text-primary)"
                    : "border-transparent text-(--text-secondary)",
                )}
                onClick={() => {
                  setCategory(option.value);
                  setBoardIndex(0);
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {categoryBoards.length > 0 ? (
          <div
            className="mt-3.5 flex min-h-[19px] scrollbar-none items-baseline gap-5 overflow-x-auto font-['JetBrains_Mono',ui-monospace,monospace] text-xs tracking-[0.01em] whitespace-nowrap"
            role="tablist"
            aria-label="Leaderboard"
          >
            {categoryBoards.map((option, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={cn(
                    "shrink-0",
                    selected
                      ? "border-b border-[#45c7b8] pb-0.5 font-medium text-(--text-primary)"
                      : "text-[#76879b]",
                  )}
                  onClick={() => setBoardIndex(index)}
                >
                  {option.title}
                </button>
              );
            })}
          </div>
        ) : null}
        {board ? (
          <OverviewLeaderboardBoard
            key={`${category}-${board.id}`}
            board={board}
            leagueId={leagueId}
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
  const runnerUpCount = runnerUp?.managerId
    ? runnerUpFinishesFor(overview, runnerUp.managerId)
    : 0;

  return (
    <section className="champion-hall">
      <div className="champion-beam" />
      <div className="champion-banner">
        <div className="champion-pennant">
          <div className="champion-trim" />
          <div className="font-mono text-[11px] tracking-[0.22em] text-(--text-secondary)">
            LEAGUE CHAMPION
          </div>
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

function buildCategoryBoards(
  overview: LeagueOverviewResponse,
): Record<LeaderboardCategory, OverviewBoardSpec[]> {
  const titles: OverviewBoardSpec[] = [
    {
      id: "championships",
      title: "Champions",
      empty: "No titles yet.",
      rows: finishRows(overview.leaderboards.championships),
      valueNoun: "title",
    },
    {
      id: "runnerUps",
      title: "Runner-ups",
      empty: "No runner-up yet.",
      rows: finishRows(overview.leaderboards.runnerUps),
      valueNoun: "runner-up",
      valueNounPlural: "runner-ups",
    },
    {
      id: "history",
      title: "History",
      empty: "No seasons yet.",
      rows: [],
      historyRows: historyRows(overview.seasonResults),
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

function runnerUpFinishesFor(
  overview: LeagueOverviewResponse,
  managerId: string,
): number {
  return (
    overview.leaderboards.runnerUps.find((entry) => entry.managerId === managerId)
      ?.runnerUpFinishes ?? 0
  );
}
