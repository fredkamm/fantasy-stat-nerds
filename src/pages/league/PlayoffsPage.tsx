import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { SeasonsHubResponse } from "../../../shared/api/seasons";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { fetchSeasonsHub, SeasonsApiError } from "../../lib/api/seasons";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatPct, formatRecord } from "../../lib/format/record";

export function PlayoffsPage() {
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
          setError(
            err instanceof SeasonsApiError ? err.message : "Could not load playoff history.",
          );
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

  if (loading) return <LoadingState label="Loading playoff history" />;
  if (error) return <ErrorState title="Playoff history unavailable" message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-10">
      <SectionHeader
        title="Playoff history"
        description={`Win% highlighted at ${data.playoffSampleMinimum}+ playoff games.`}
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
                <th className="px-3 py-2">App%</th>
                <th className="px-3 py-2">Games</th>
                <th className="px-3 py-2">W-L-T</th>
                <th className="px-3 py-2">Win%</th>
                <th className="px-3 py-2">Titles</th>
                <th className="px-3 py-2">Second</th>
              </tr>
            </thead>
            <tbody>
              {data.playoffLeaderboard.map((row) => (
                <tr
                  key={row.manager.managerId ?? row.manager.displayName ?? "row"}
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
                    {formatPct(row.playoffAppearancePercentage)}
                    {row.playoffAppearances > 0 ? (
                      <span className="ml-1 text-xs text-(--text-secondary)">
                        ({row.playoffAppearances})
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">{row.playoffGames}</td>
                  <td className="px-3 py-2">
                    {formatRecord(row.playoffWins, row.playoffLosses, row.playoffTies)}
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
    </div>
  );
}
