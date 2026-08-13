import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type { PlayoffImplicationsResponse } from "../../../shared/api/playoffImplications";
import type {
  SeasonBracketGameDto,
  SeasonDetailResponse,
  SeasonManagerRef,
} from "../../../shared/api/seasons";
import { PlayoffRaceSection } from "../../components/league/PlayoffRaceSection";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import {
  fetchPlayoffImplications,
  PlayoffImplicationsApiError,
} from "../../lib/api/playoffImplications";
import { fetchSeasonDetail, SeasonsApiError } from "../../lib/api/seasons";
import { managerLabel as formatManagerLabel } from "../../lib/format/managerLabel";

function managerLabel(ref: SeasonManagerRef | null | undefined): string {
  return formatManagerLabel(ref, "—");
}

function formatRecord(wins: number, losses: number, ties: number): string {
  if (ties > 0) return `${wins}-${losses}-${ties}`;
  return `${wins}-${losses}`;
}

function BracketGameRow({ game }: { game: SeasonBracketGameDto }) {
  return (
    <li className="rounded-md border border-(--border) bg-(--surface) px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        {game.isChampionship ? <Badge tone="accent">Championship</Badge> : null}
        {game.placement != null ? <Badge>p={game.placement}</Badge> : null}
        {game.round != null ? <Badge>R{game.round}</Badge> : null}
      </div>
      <p className="mt-1">
        {managerLabel(game.team1)} vs {managerLabel(game.team2)}
      </p>
      <p className="text-(--text-secondary)">
        Winner {managerLabel(game.winner)} · Loser {managerLabel(game.loser)}
      </p>
    </li>
  );
}

export function SeasonPage() {
  const { leagueId = "", season = "" } = useParams();
  const [searchParams] = useSearchParams();
  const weekParam = searchParams.get("week");
  const focusWeek = weekParam ? Number(weekParam) : null;
  const weekRefs = useRef<Map<number, HTMLElement | null>>(new Map());

  const [data, setData] = useState<SeasonDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [implications, setImplications] = useState<PlayoffImplicationsResponse | null>(null);
  const [implicationsError, setImplicationsError] = useState<string | null>(null);
  const [implicationsLoading, setImplicationsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const detail = await fetchSeasonDetail(leagueId, season);
        if (!cancelled) setData(detail);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof SeasonsApiError ? err.message : "Could not load season.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (leagueId && season) void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, season]);

  useEffect(() => {
    let cancelled = false;
    async function loadImplications() {
      if (!data?.season.isCurrentSeason) {
        setImplications(null);
        setImplicationsError(null);
        setImplicationsLoading(false);
        return;
      }
      setImplicationsLoading(true);
      setImplicationsError(null);
      try {
        const result = await fetchPlayoffImplications(leagueId, season);
        if (!cancelled) setImplications(result);
      } catch (err) {
        if (!cancelled) {
          setImplications(null);
          setImplicationsError(
            err instanceof PlayoffImplicationsApiError
              ? err.message
              : "Could not load playoff implications.",
          );
        }
      } finally {
        if (!cancelled) setImplicationsLoading(false);
      }
    }
    if (leagueId && season && data) void loadImplications();
    return () => {
      cancelled = true;
    };
  }, [leagueId, season, data]);

  useEffect(() => {
    if (!data || focusWeek == null || Number.isNaN(focusWeek)) return;
    const node = weekRefs.current.get(focusWeek);
    node?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [data, focusWeek]);

  if (loading) return <LoadingState label="Loading season" />;
  if (error) return <ErrorState title="Season unavailable" message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <Link
          to={`/leagues/${leagueId}/seasons`}
          className="text-sm font-medium text-(--accent)"
        >
          ← All seasons
        </Link>
        <SectionHeader
          title={`Season ${data.season.season ?? data.season.leagueSeasonId}`}
          description={data.season.name ?? "Season summary for this league only."}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Champion"
          value={managerLabel(data.champion)}
          detail={data.runnerUp ? `Runner-up ${managerLabel(data.runnerUp)}` : "Runner-up —"}
        />
        <StatCard
          label="League size"
          value={String(data.season.leagueSize ?? "—")}
          detail={
            data.season.playoffSize != null
              ? `Playoff size ${data.season.playoffSize}`
              : "Playoff size unknown"
          }
        />
        <StatCard
          label="Regular games"
          value={String(data.summary.regularSeasonGames)}
          detail={`Playoff ${data.summary.playoffGames} · Consolation ${data.summary.consolationGames}`}
        />
        <StatCard
          label="Bracket"
          value={data.bracket.available ? "Available" : "Unavailable"}
          detail={
            data.bracket.available
              ? `${data.bracket.table.length} bracket games`
              : "Other season info still shown"
          }
        />
      </div>

      {data.season.isCurrentSeason ? (
        <PlayoffRaceSection
          leagueId={leagueId}
          data={implications}
          loading={implicationsLoading}
          error={implicationsError}
        />
      ) : null}

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold">Regular-season standings</h3>
        <div className="overflow-x-auto rounded-lg border border-(--border)">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-(--border) text-(--text-secondary)">
              <tr>
                <th className="px-3 py-2">Manager</th>
                <th className="px-3 py-2">Record</th>
                <th className="px-3 py-2">PF</th>
                <th className="px-3 py-2">PA</th>
                <th className="px-3 py-2">Finish</th>
              </tr>
            </thead>
            <tbody>
              {data.standings.map((row) => (
                <tr
                  key={row.manager.managerId ?? row.manager.displayName ?? "standing"}
                  className="border-b border-(--border)"
                >
                  <td className="px-3 py-2 font-medium">
                    {row.manager.managerId ? (
                      <Link to={`/leagues/${leagueId}/managers/${row.manager.managerId}`}>
                        {managerLabel(row.manager)}
                      </Link>
                    ) : (
                      managerLabel(row.manager)
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {formatRecord(
                      row.regularSeason.wins,
                      row.regularSeason.losses,
                      row.regularSeason.ties,
                    )}
                  </td>
                  <td className="px-3 py-2">{row.pointsFor.toFixed(1)}</td>
                  <td className="px-3 py-2">{row.pointsAgainst.toFixed(1)}</td>
                  <td className="px-3 py-2">
                    {row.championship
                      ? "Champion"
                      : row.runnerUp
                        ? "Runner-up"
                        : row.playoffAppearance
                          ? "Playoffs"
                          : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold">Playoff teams</h3>
        {data.playoffTeams.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">No playoff teams identified.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {data.playoffTeams.map((team) => (
              <li key={team.managerId ?? team.displayName ?? "team"}>
                <Badge tone="accent">{managerLabel(team)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Playoff bracket"
          description="Round-based view from Sleeper bracket data. Unusual formats stay as listed rounds — no invented tree."
        />
        {!data.bracket.available ? (
          <EmptyState
            title="Bracket unavailable"
            description="Sleeper did not return usable bracket data for this season. Standings and matchups are still shown."
          />
        ) : (
          <>
            {data.bracket.winnersRounds.map((round) => (
              <div key={`w-${round.label}`} className="space-y-2">
                <h4 className="font-semibold">{round.label}</h4>
                <ul className="space-y-2">
                  {round.games.map((game, index) => (
                    <BracketGameRow
                      key={`w-${round.round}-${game.match}-${index}`}
                      game={game}
                    />
                  ))}
                </ul>
              </div>
            ))}
            {data.bracket.losersRounds.map((round) => (
              <div key={`l-${round.label}`} className="space-y-2">
                <h4 className="font-semibold">{round.label}</h4>
                <ul className="space-y-2">
                  {round.games.map((game, index) => (
                    <BracketGameRow
                      key={`l-${round.round}-${game.match}-${index}`}
                      game={game}
                    />
                  ))}
                </ul>
              </div>
            ))}

            <div className="space-y-2">
              <h4 className="font-semibold">Accessible bracket table</h4>
              <div className="overflow-x-auto rounded-lg border border-(--border)">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-(--border) text-(--text-secondary)">
                    <tr>
                      <th className="px-3 py-2">Bracket</th>
                      <th className="px-3 py-2">Round</th>
                      <th className="px-3 py-2">Team 1</th>
                      <th className="px-3 py-2">Team 2</th>
                      <th className="px-3 py-2">Winner</th>
                      <th className="px-3 py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bracket.table.map((game, index) => (
                      <tr
                        key={`${game.bracket}-${game.round}-${game.match}-${index}`}
                        className="border-b border-(--border)"
                      >
                        <td className="px-3 py-2">{game.bracket}</td>
                        <td className="px-3 py-2">{game.round ?? "—"}</td>
                        <td className="px-3 py-2">{managerLabel(game.team1)}</td>
                        <td className="px-3 py-2">{managerLabel(game.team2)}</td>
                        <td className="px-3 py-2">{managerLabel(game.winner)}</td>
                        <td className="px-3 py-2">
                          {game.isChampionship
                            ? "Championship"
                            : game.placement != null
                              ? `p=${game.placement}`
                              : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold">Major season records</h3>
        {data.notables.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">No countable notable games.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {data.notables.map((item) => (
              <li key={item.label}>
                <Link to={item.detailPath} className="font-medium">
                  {item.label}
                </Link>
                <span className="text-(--text-secondary)">
                  {" "}
                  · W{item.week}: {item.homeLabel} {item.homeScore.toFixed(1)} –{" "}
                  {item.awayScore.toFixed(1)} {item.awayLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h3 className="font-display text-lg font-semibold">Weekly matchups</h3>
        {data.weeks.length === 0 ? (
          <EmptyState title="No matchups" description="No matchup weeks loaded for this season." />
        ) : (
          data.weeks.map((weekGroup) => (
            <div
              key={weekGroup.week}
              ref={(node) => {
                weekRefs.current.set(weekGroup.week, node);
              }}
              id={`week-${weekGroup.week}`}
              className={
                focusWeek === weekGroup.week
                  ? "space-y-2 rounded-md border border-(--accent) p-3"
                  : "space-y-2"
              }
            >
              <h4 className="font-semibold">
                Week {weekGroup.week}{" "}
                <span className="text-sm font-normal text-(--text-secondary)">
                  ({weekGroup.stage})
                </span>
              </h4>
              <ul className="space-y-2">
                {weekGroup.matchups.map((matchup) => (
                  <li key={`${matchup.week}-${matchup.matchupPairId}-${matchup.kind}`}>
                    {matchup.matchupPairId != null ? (
                      <Link
                        to={matchup.detailPath}
                        className="block rounded-md border border-(--border) bg-(--surface) px-3 py-2 text-sm hover:bg-(--surface-elevated)"
                      >
                        <MatchupLine matchup={matchup} />
                      </Link>
                    ) : (
                      <div className="rounded-md border border-(--border) bg-(--surface) px-3 py-2 text-sm">
                        <MatchupLine matchup={matchup} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function MatchupLine({
  matchup,
}: {
  matchup: SeasonDetailResponse["weeks"][number]["matchups"][number];
}) {
  return (
    <>
      <div className="flex flex-wrap gap-1">
        <Badge>{matchup.stage}</Badge>
        <Badge>{matchup.kind}</Badge>
        {matchup.countsAsGame ? <Badge tone="accent">Counts</Badge> : null}
      </div>
      <p className="mt-1">
        {managerLabel(matchup.home?.manager ?? null)}{" "}
        {matchup.home?.score != null ? matchup.home.score.toFixed(1) : "—"} –{" "}
        {matchup.away?.score != null ? matchup.away.score.toFixed(1) : "—"}{" "}
        {managerLabel(matchup.away?.manager ?? null)}
      </p>
    </>
  );
}
