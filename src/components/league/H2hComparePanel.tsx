import { useEffect, useState } from "react";
import type { H2hCompareResponse, H2hManagerOption } from "../../../shared/api/h2h";
import { fetchH2hCompare, H2hApiError } from "../../lib/api/h2h";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatPct, formatRecord } from "../../lib/format/record";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { SectionHeader } from "../ui/SectionHeader";

export function H2hComparePanel({
  leagueId,
  managers,
}: {
  leagueId: string;
  managers: H2hManagerOption[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [data, setData] = useState<H2hCompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle(managerId: string) {
    setSelected((current) => {
      if (current.includes(managerId)) return current.filter((id) => id !== managerId);
      if (current.length >= 4) return current;
      return [...current, managerId];
    });
  }

  useEffect(() => {
    if (selected.length < 2) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const compare = await fetchH2hCompare(leagueId, selected);
        if (!cancelled) setData(compare);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof H2hApiError ? err.message : "Compare failed.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, selected]);

  const showCompare = selected.length >= 2;

  return (
    <section className="space-y-4">
      <SectionHeader title="Compare" />
      <div className="flex flex-wrap gap-2">
        {managers.map((manager) => {
          const active = selected.includes(manager.managerId);
          return (
            <button
              key={manager.managerId}
              type="button"
              onClick={() => toggle(manager.managerId)}
              className={
                active
                  ? "rounded-md bg-(--accent-soft) px-3 py-2 text-sm font-medium text-(--accent)"
                  : "rounded-md border border-(--border) px-3 py-2 text-sm"
              }
            >
              {managerLabel(manager)}
            </button>
          );
        })}
      </div>
      {showCompare && loading ? <LoadingState label="Comparing" /> : null}
      {showCompare && error ? <ErrorState title="Compare failed" message={error} /> : null}
      {showCompare && data ? (
        <div className="overflow-x-auto rounded-lg border border-(--border)">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-(--border) text-(--text-secondary)">
              <tr>
                <th className="px-3 py-2">Manager</th>
                <th className="px-3 py-2">Record</th>
                <th className="px-3 py-2">Win%</th>
                <th className="px-3 py-2">PF</th>
                <th className="px-3 py-2">PPG</th>
                <th className="px-3 py-2">Titles</th>
              </tr>
            </thead>
            <tbody>
              {data.managers.map((row) => (
                <tr key={row.manager.managerId} className="border-b border-(--border)">
                  <td className="px-3 py-2 font-medium">{managerLabel(row.manager)}</td>
                  <td className="px-3 py-2">
                    {formatRecord(row.wins, row.losses, row.ties)}
                  </td>
                  <td className="px-3 py-2">{formatPct(row.winningPercentage)}</td>
                  <td className="px-3 py-2">{row.pointsFor.toFixed(1)}</td>
                  <td className="px-3 py-2">
                    {row.pointsPerGame != null ? row.pointsPerGame.toFixed(1) : "—"}
                  </td>
                  <td className="px-3 py-2">{row.championships}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
