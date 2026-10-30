import { useMemo, useState } from "react";
import type {
  ChampionPreview,
  LeagueOverviewResponse,
} from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { FinishHighlight } from "./FinishHighlight";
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
  const [openBoardId, setOpenBoardId] = useState<string | null>("championships");

  const champion = overview.latestChampion;
  const runnerUp = overview.latestRunnerUp;
  const championTitles = champion?.managerId
    ? titlesFor(overview, champion.managerId)
    : 0;
  const runnerUpFinishes = runnerUp?.managerId
    ? runnerUpFinishesFor(overview, runnerUp.managerId)
    : 0;
  const honorSeason = champion?.season ?? runnerUp?.season;

  const avatars = useMemo(() => avatarByManager(overview), [overview]);
  const boardsByCategory = useMemo(
    () => buildCategoryBoards(overview, avatars),
    [overview, avatars],
  );

  const categoryBoards = boardsByCategory[category];

  function selectCategory(next: LeaderboardCategory) {
    setCategory(next);
    const first = boardsByCategory[next][0];
    setOpenBoardId(first?.id ?? null);
  }

  function toggleBoard(id: string) {
    setOpenBoardId((current) => (current === id ? null : id));
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-xs font-semibold tracking-[0.14em] text-(--text-secondary) uppercase">
          {honorSeason ? `${honorSeason} championship` : "Championship"}
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <FinishHighlight
            label="Champion"
            finish={champion}
            avatarUrl={avatarFor(champion, avatars)}
            leagueId={leagueId}
            empty="No champ on record yet."
            detail={champion ? countLabel(championTitles, "title") : undefined}
            showSeason={false}
            nameClassName="text-(--warning)"
          />
          <FinishHighlight
            label="Second place"
            finish={runnerUp}
            avatarUrl={avatarFor(runnerUp, avatars)}
            leagueId={leagueId}
            empty="No second-place finish on record yet."
            detail={runnerUp ? countLabel(runnerUpFinishes, "second") : undefined}
            showSeason={false}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-(--text-secondary) uppercase">
          Leaderboards
        </h2>
        <ChipToggleGroup
          label="Leaderboard category"
          variant="chips"
          value={category}
          onChange={selectCategory}
          options={CATEGORY_OPTIONS}
        />
        {categoryBoards.length > 0 ? (
          <OverviewLeaderboardBoard
            boards={categoryBoards}
            openId={openBoardId}
            onToggle={toggleBoard}
            leagueId={leagueId}
          />
        ) : null}
      </section>
    </div>
  );
}

function buildCategoryBoards(
  overview: LeagueOverviewResponse,
  avatars: ReadonlyMap<string, string | null>,
): Record<LeaderboardCategory, OverviewBoardSpec[]> {
  const titles: OverviewBoardSpec[] = [
    {
      id: "championships",
      title: "Championships",
      empty: "No titles yet.",
      rows: withAvatars(finishRows(overview.leaderboards.championships), avatars),
      valueClass: "text-(--accent)",
      valueNoun: "title",
    },
    {
      id: "runnerUps",
      title: "Second place",
      empty: "No second-place finishes yet.",
      rows: withAvatars(finishRows(overview.leaderboards.runnerUps), avatars),
      valueClass: "text-(--accent)",
      valueNoun: "2nd place",
      valueNounPlural: "2nd place",
    },
  ];

  const wins: OverviewBoardSpec[] = [
    {
      id: "careerWins",
      title: "H2H wins",
      empty: "No wins yet.",
      rows: withAvatars(
        winsRows(overview.leaderboards.careerWins, (entry) =>
          countLabel(entry.seasons, "season"),
        ),
        avatars,
      ),
      valueClass: "text-(--accent)",
    },
  ];
  if (overview.leagueMedianEnabled) {
    wins.push({
      id: "medianWins",
      title: "Median wins",
      empty: "No median wins yet.",
      rows: withAvatars(
        winsRows(overview.leaderboards.medianWins, (entry) =>
          countLabel(entry.seasons, "median season"),
        ),
        avatars,
      ),
      valueClass: "text-(--accent)",
    });
  }

  const scoring: OverviewBoardSpec[] = [
    {
      id: "highestScores",
      title: "Highest scores",
      empty: "No scored games yet.",
      rows: withAvatars(highScoreRows(overview.leaderboards.highestScores), avatars),
      valueClass: "text-(--accent)",
    },
    {
      id: "seasonScoring",
      title: "Avg points per season",
      empty: "No season scoring yet.",
      rows: withAvatars(seasonScoringRows(overview.leaderboards.seasonScoring), avatars),
      valueClass: "text-(--accent)",
    },
  ];

  const playoffs: OverviewBoardSpec[] = [
    {
      id: "playoffWins",
      title: "Playoff wins",
      empty: "No playoff wins yet.",
      rows: withAvatars(
        winsRows(overview.leaderboards.playoffWins, (entry) =>
          countLabel(entry.playoffAppearances, "appearance"),
        ),
        avatars,
      ),
      valueClass: "text-(--accent)",
    },
    {
      id: "playoffLosses",
      title: "Playoff losses",
      empty: "No playoff losses yet.",
      rows: withAvatars(
        winsRows(overview.leaderboards.playoffLosses, (entry) =>
          countLabel(entry.playoffAppearances, "appearance"),
        ),
        avatars,
      ),
      valueClass: "text-(--accent)",
    },
  ];

  return { titles, wins, scoring, playoffs };
}

function avatarByManager(overview: LeagueOverviewResponse) {
  return new Map(
    overview.managers.map((manager) => [manager.managerId, manager.avatarUrl]),
  );
}

/** Undefined when there is no manager, so the card stays text-only. */
function avatarFor(
  finish: ChampionPreview | null,
  avatars: ReadonlyMap<string, string | null>,
): string | null | undefined {
  if (!finish?.managerId) return undefined;
  return avatars.get(finish.managerId) ?? null;
}

function withAvatars<T extends { managerId: string }>(
  rows: T[],
  avatars: ReadonlyMap<string, string | null>,
) {
  return rows.map((row) => ({
    ...row,
    avatarUrl: avatars.get(row.managerId) ?? null,
  }));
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
