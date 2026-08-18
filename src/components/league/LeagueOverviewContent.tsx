import { useState } from "react";
import { ChartColumn, Flag, Flame, Medal, Scale, Swords, TrendingDown, Trophy } from "lucide-react";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import { SectionHeader } from "../ui/SectionHeader";
import { FinishHighlight } from "./FinishHighlight";
import { LeaderboardCard } from "./LeaderboardCard";
import {
  finishRows,
  highScoreRows,
  seasonScoringRows,
  winsRows,
} from "./overviewBoardRows";

type BoardId =
  | "championships"
  | "runnerUps"
  | "careerWins"
  | "medianWins"
  | "playoffWins"
  | "playoffLosses"
  | "highestScores"
  | "seasonScoring";

export function LeagueOverviewContent({
  overview,
  leagueId,
}: {
  overview: LeagueOverviewResponse;
  leagueId: string;
}) {
  const [openBoard, setOpenBoard] = useState<BoardId | null>("championships");
  const champion = overview.latestChampion;
  const runnerUp = overview.latestRunnerUp;
  const championTitles = champion?.managerId
    ? titlesFor(overview, champion.managerId)
    : 0;
  const runnerUpTitles = runnerUp?.managerId
    ? titlesFor(overview, runnerUp.managerId)
    : 0;
  const runnerUpFinishes = runnerUp?.managerId
    ? runnerUpFinishesFor(overview, runnerUp.managerId)
    : 0;
  const honorSeason = champion?.season ?? runnerUp?.season;

  function toggle(id: BoardId) {
    setOpenBoard((current) => (current === id ? null : id));
  }

  function board(id: BoardId) {
    return {
      id,
      open: openBoard === id,
      onToggle: () => toggle(id),
      leagueId,
    };
  }

  return (
    <div className="space-y-10">
      <section>
        <SectionHeader
          title={honorSeason ? `${honorSeason} championship` : "Championship"}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FinishHighlight
            label="Champion"
            icon={Trophy}
            iconTone="warning"
            finish={champion}
            leagueId={leagueId}
            empty="No champ on record yet."
            detail={champion ? countLabel(championTitles, "title") : undefined}
            showSeason={false}
          />
          <FinishHighlight
            label="Second place"
            icon={Medal}
            iconTone="neutral"
            finish={runnerUp}
            leagueId={leagueId}
            empty="No second-place finish on record yet."
            detail={
              runnerUp
                ? `${runnerUpFinishes} second · ${countLabel(runnerUpTitles, "title")}`
                : undefined
            }
            showSeason={false}
          />
        </div>
      </section>

      <section>
        <SectionHeader title="All-time" />
        <div className="flex flex-col gap-2">
          <LeaderboardCard
            {...board("championships")}
            title="Championships"
            icon={Trophy}
            iconTone="warning"
            rows={finishRows(overview.leaderboards.championships)}
            empty="No titles yet."
            valueClass="text-(--warning)"
            valueNoun="title"
          />
          <LeaderboardCard
            {...board("runnerUps")}
            title="Second place"
            icon={Medal}
            iconTone="neutral"
            rows={finishRows(overview.leaderboards.runnerUps)}
            empty="No second-place finishes yet."
            valueClass="text-(--info)"
            valueNoun="2nd place"
            valueNounPlural="2nd place"
          />
        </div>
      </section>

      <section>
        <SectionHeader title="Wins" />
        <div className="flex flex-col gap-2">
          <LeaderboardCard
            {...board("careerWins")}
            title="H2H wins"
            icon={Swords}
            iconTone="accent"
            rows={winsRows(overview.leaderboards.careerWins, (entry) =>
              countLabel(entry.seasons, "season"),
            )}
            empty="No wins yet."
            valueClass="text-(--accent)"
          />
          {overview.leagueMedianEnabled ? (
            <LeaderboardCard
              {...board("medianWins")}
              title="Median wins"
              icon={Scale}
              iconTone="accent"
              rows={winsRows(overview.leaderboards.medianWins, (entry) =>
                countLabel(entry.seasons, "median season"),
              )}
              empty="No median wins yet."
              valueClass="text-(--accent)"
            />
          ) : null}
        </div>
      </section>

      <section>
        <SectionHeader title="Scoring" />
        <div className="flex flex-col gap-2">
          <LeaderboardCard
            {...board("highestScores")}
            title="Highest scores"
            icon={Flame}
            iconTone="warning"
            rows={highScoreRows(overview.leaderboards.highestScores)}
            empty="No scored games yet."
            valueClass="text-(--warning)"
          />
          <LeaderboardCard
            {...board("seasonScoring")}
            title="Avg points per season"
            icon={ChartColumn}
            iconTone="accent"
            rows={seasonScoringRows(overview.leaderboards.seasonScoring)}
            empty="No season scoring yet."
            valueClass="text-(--accent)"
          />
        </div>
      </section>

      <section>
        <SectionHeader title="Playoffs" />
        <div className="flex flex-col gap-2">
          <LeaderboardCard
            {...board("playoffWins")}
            title="Playoff wins"
            icon={Flag}
            iconTone="success"
            rows={winsRows(overview.leaderboards.playoffWins, (entry) =>
              countLabel(entry.playoffAppearances, "appearance"),
            )}
            empty="No playoff wins yet."
            valueClass="text-(--success)"
          />
          <LeaderboardCard
            {...board("playoffLosses")}
            title="Playoff losses"
            icon={TrendingDown}
            iconTone="danger"
            rows={winsRows(overview.leaderboards.playoffLosses, (entry) =>
              countLabel(entry.playoffAppearances, "appearance"),
            )}
            empty="No playoff losses yet."
            valueClass="text-(--danger)"
          />
        </div>
      </section>
    </div>
  );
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
