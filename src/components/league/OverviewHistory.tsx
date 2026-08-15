import { Medal, Scale, Trophy } from "lucide-react";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import { SectionHeader } from "../ui/SectionHeader";
import { FinishHighlight } from "./FinishHighlight";
import { FinishLeaderboard } from "./FinishLeaderboard";
import { StatLeaderboard } from "./StatLeaderboard";

export function OverviewHistory({
  overview,
  leagueId,
}: {
  overview: LeagueOverviewResponse;
  leagueId: string;
}) {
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

  return (
    <div className="space-y-10">
      <section>
        <SectionHeader title="Last championship" />
        <div className="grid gap-3 sm:grid-cols-2">
          <FinishHighlight
            label="Champion"
            icon={Trophy}
            iconTone="warning"
            finish={champion}
            leagueId={leagueId}
            empty="No champ on record yet."
            detail={
              champion
                ? `${championTitles} title${championTitles === 1 ? "" : "s"}`
                : undefined
            }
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
                ? `${runnerUpFinishes} second · ${runnerUpTitles} title${runnerUpTitles === 1 ? "" : "s"}`
                : undefined
            }
          />
        </div>
      </section>

      <section>
        <SectionHeader title="All-time" />
        <div className="grid gap-3 lg:grid-cols-2">
          <FinishLeaderboard
            title="Championships"
            icon={Trophy}
            iconTone="warning"
            valueTone="warning"
            entries={overview.leaderboards.championships}
            empty="No titles yet."
            leagueId={leagueId}
            valueNoun="title"
          />
          <FinishLeaderboard
            title="Second place"
            icon={Medal}
            iconTone="neutral"
            valueTone="info"
            entries={overview.leaderboards.runnerUps}
            empty="No second-place finishes yet."
            leagueId={leagueId}
            valueNoun="2nd place"
            valueNounPlural="2nd place"
          />
        </div>
      </section>

      <section>
        <SectionHeader title="Wins" />
        <div className="grid gap-3 lg:grid-cols-2">
          <StatLeaderboard
            title="H2H wins"
            entries={overview.leaderboards.careerWins}
            empty="No wins yet."
            leagueId={leagueId}
            valueClass="text-(--accent)"
            detail={(entry) =>
              entry.seasons === 1 ? "1 season" : `${entry.seasons} seasons`
            }
          />
          <StatLeaderboard
            title="Median wins"
            entries={overview.leaderboards.medianWins}
            empty="No league median"
            emptyDescription="This league never played an extra game against the weekly median."
            emptyIcon={Scale}
            leagueId={leagueId}
            valueClass="text-(--accent)"
            detail={(entry) =>
              entry.seasons === 1 ? "1 median season" : `${entry.seasons} median seasons`
            }
          />
        </div>
      </section>

      <section>
        <SectionHeader title="Playoffs" />
        <div className="grid gap-3 lg:grid-cols-2">
          <StatLeaderboard
            title="Playoff wins"
            entries={overview.leaderboards.playoffWins}
            empty="No playoff wins yet."
            leagueId={leagueId}
            valueClass="text-(--success)"
            detail={(entry) =>
              entry.playoffAppearances === 1
                ? "1 appearance"
                : `${entry.playoffAppearances} appearances`
            }
          />
          <StatLeaderboard
            title="Playoff losses"
            entries={overview.leaderboards.playoffLosses}
            empty="No playoff losses yet."
            leagueId={leagueId}
            valueClass="text-(--danger)"
            detail={(entry) =>
              entry.playoffAppearances === 1
                ? "1 appearance"
                : `${entry.playoffAppearances} appearances`
            }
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
