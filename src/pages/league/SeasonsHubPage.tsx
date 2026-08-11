import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { SeasonsHubResponse } from "../../../shared/api/seasons";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { fetchSeasonsHub, SeasonsApiError } from "../../lib/api/seasons";

function managerLabel(ref: {
  displayName: string | null;
  username: string | null;
  managerId: string | null;
}): string {
  return ref.displayName || ref.username || ref.managerId || "Unknown";
}

function formatPct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 1000) / 10}%`;
}

export function SeasonsHubPage() {
  const { leagueId = "" } = useParams();
  const [data, setData] = useState<SeasonsHubResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const hub = await fetchSeasonsHub(leagueId);
        if (!cancelled) setData(hub);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof SeasonsApiError ? err.message : "Could not load seasons.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (leagueId) void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId]);

  if (loading) return <LoadingState label="Loading seasons" />;
  if (error) return <ErrorState title="Seasons unavailable" message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-10">
      <SectionHeader
        title="Seasons / Playoffs"
        description="Connected Sleeper seasons for this league, with league-wide playoff records."
      />

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold">Season list</h3>
        {data.seasons.length === 0 ? (
          <EmptyState title="No seasons" description="No connected seasons were assembled." />
        ) : (
          <ul className="space-y-2">
            {data.seasons.map((season) => {
              const segment = season.season ?? season.leagueSeasonId;
              return (
                <li key={season.leagueSeasonId}>
                  <Link
                    to={`/leagues/${leagueId}/seasons/${segment}`}
                    className="block rounded-md border border-(--border) bg-(--surface) px-4 py-3 hover:bg-(--surface-elevated)"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">
                        {season.season ?? season.leagueSeasonId}
                        {season.isCurrentSeason ? " (current)" : ""}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {season.bracketAvailable ? (
                          <Badge tone="accent">Bracket</Badge>
                        ) : (
                          <Badge>No bracket</Badge>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-(--text-secondary)">
                      Size {season.leagueSize ?? "—"}
                      {season.playoffSize != null ? ` · playoff ${season.playoffSize}` : ""}
                      {" · "}
                      Champ {season.champion ? managerLabel(season.champion) : "—"}
                      {" · "}
                      Runner-up {season.runnerUp ? managerLabel(season.runnerUp) : "—"}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <SectionHeader
          title="Playoff history"
          description={`League-wide playoff records. Winning percentage highlighted when sample ≥ ${data.playoffSampleMinimum} playoff games.`}
        />
        {data.playoffLeaderboard.length === 0 ? (
          <EmptyState
            title="No playoff history"
            description="No playoff appearances were found in this league history."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-(--border)">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-(--border) text-(--text-secondary)">
                <tr>
                  <th className="px-3 py-2">Manager</th>
                  <th className="px-3 py-2">Apps</th>
                  <th className="px-3 py-2">Games</th>
                  <th className="px-3 py-2">W-L-T</th>
                  <th className="px-3 py-2">Win%</th>
                  <th className="px-3 py-2">Titles</th>
                  <th className="px-3 py-2">Runner-up</th>
                </tr>
              </thead>
              <tbody>
                {data.playoffLeaderboard.map((row) => (
                  <tr key={row.manager.managerId ?? row.manager.displayName ?? "row"} className="border-b border-(--border)">
                    <td className="px-3 py-2 font-medium">
                      {row.manager.managerId ? (
                        <Link to={`/leagues/${leagueId}/managers/${row.manager.managerId}`}>
                          {managerLabel(row.manager)}
                        </Link>
                      ) : (
                        managerLabel(row.manager)
                      )}
                    </td>
                    <td className="px-3 py-2">{row.playoffAppearances}</td>
                    <td className="px-3 py-2">{row.playoffGames}</td>
                    <td className="px-3 py-2">
                      {row.playoffWins}-{row.playoffLosses}
                      {row.playoffTies > 0 ? `-${row.playoffTies}` : ""}
                    </td>
                    <td className="px-3 py-2">
                      {row.sampleMet ? formatPct(row.playoffWinningPercentage) : "—"}
                      {!row.sampleMet && row.playoffGames > 0 ? (
                        <span className="ml-1 text-xs text-(--text-secondary)">(small sample)</span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">{row.championships}</td>
                    <td className="px-3 py-2">{row.runnerUpFinishes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
