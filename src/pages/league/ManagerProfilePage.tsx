import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { ManagerProfileResponse } from "../../../shared/api/managerProfile";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import {
  fetchManagerProfile,
  ManagerProfileApiError,
} from "../../lib/api/managerProfile";
import { formatSeasonSpan } from "../../lib/format/seasons";

function formatRecord(record: { wins: number; losses: number; ties: number }): string {
  if (record.ties > 0) return `${record.wins}-${record.losses}-${record.ties}`;
  return `${record.wins}-${record.losses}`;
}

function formatPct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 1000) / 10}%`;
}

function initials(name: string | null, username: string | null): string {
  const source = name || username || "?";
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function finishLabel(row: ManagerProfileResponse["seasonHistory"][number]): string {
  if (row.championship) return "Champion";
  if (row.runnerUp) return "Runner-up";
  if (row.playoffAppearance) return "Playoffs";
  return "—";
}

export function ManagerProfilePage() {
  const { leagueId = "", managerId = "" } = useParams();

  if (!leagueId || !managerId) {
    return (
      <ErrorState
        title="Missing manager"
        message="League id and manager id are required for this profile."
      />
    );
  }

  return <ManagerProfileLoaded leagueId={leagueId} managerId={managerId} />;
}

function ManagerProfileLoaded({
  leagueId,
  managerId,
}: {
  leagueId: string;
  managerId: string;
}) {
  const [data, setData] = useState<ManagerProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const profile = await fetchManagerProfile(leagueId, managerId);
        if (!cancelled) setData(profile);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ManagerProfileApiError) {
          setError(
            err.code === "not_found"
              ? "That manager was not found in this league history."
              : err.message,
          );
        } else {
          setError("Could not load manager profile.");
        }
        setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, managerId, reloadKey]);

  if (loading) {
    return <LoadingState label="Loading manager profile" />;
  }

  if (error) {
    return (
      <ErrorState
        title="Manager profile failed"
        message={error}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );
  }

  if (!data) return null;

  const title = data.displayName || data.username || data.managerId;
  const isCurrent = data.membershipStatus === "current";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeader
          title={title}
          description={`League-scoped profile for ${data.league.name ?? "this league"} — stats from this league history only.`}
        />
        <Link
          to={`/leagues/${leagueId}/members`}
          className="min-h-touch inline-flex items-center text-sm font-medium"
        >
          Back to leaguemates
        </Link>
      </div>

      <header className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
        {data.avatarUrl ? (
          <img
            src={data.avatarUrl}
            alt=""
            className="size-20 rounded-full object-cover"
            width={80}
            height={80}
          />
        ) : (
          <div
            className="font-display flex size-20 items-center justify-center rounded-full bg-(--accent-soft) text-2xl font-semibold text-(--accent)"
            aria-hidden
          >
            {initials(data.displayName, data.username)}
          </div>
        )}
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge tone={isCurrent ? "success" : "neutral"}>
              {isCurrent ? "Current member" : "Former / alumni"}
            </Badge>
            {data.championships > 0 ? (
              <Badge tone="accent">
                {data.championships} title{data.championships === 1 ? "" : "s"}
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-(--text-secondary)">
            {data.username ? `@${data.username}` : "username unavailable"}
            {data.teamName ? ` · ${data.teamName}` : ""}
          </p>
          <p className="text-sm text-(--text-secondary)">
            Seasons:{" "}
            {data.seasonsParticipated.length > 0
              ? formatSeasonSpan(data.seasonsParticipated)
              : "none"}
          </p>
        </div>
      </header>

      {data.warnings.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-(--warning)">
          {data.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      <section className="space-y-3">
        <SectionHeader title="Current roster" description="Tip-season roster for this league only." />
        {data.currentRoster == null ? (
          <EmptyState
            title="Not a current member"
            description="This manager is alumni for the selected league tip. No current roster is shown — nothing is fabricated."
          />
        ) : data.currentRoster.players.length === 0 ? (
          <EmptyState
            title="Roster empty or unavailable"
            description="No players were present on the tip-season roster for this manager."
          />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.currentRoster.players.map((player) => (
              <li
                key={player.playerId}
                className="rounded-md border border-(--border) bg-(--surface) px-3 py-2 text-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-(--text-primary)">
                      {player.fullName ?? `Player ${player.playerId}`}
                    </p>
                    <p className="text-(--text-secondary)">
                      {[player.position, player.team].filter(Boolean).join(" · ") ||
                        "Details unavailable"}
                    </p>
                  </div>
                  <Badge tone={player.slot === "starter" ? "accent" : "neutral"}>
                    {player.slot}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <SectionHeader
          title="Career in this league"
          description="Attributed by Sleeper user id only — replacement owners are not mixed."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Record"
            value={formatRecord({
              wins: data.career.wins,
              losses: data.career.losses,
              ties: data.career.ties,
            })}
            detail={`${data.career.games} games · ${formatPct(data.career.winningPercentage)}`}
          />
          <StatCard
            label="Regular season"
            value={formatRecord(data.career.regularSeason)}
          />
          <StatCard
            label="Playoffs"
            value={formatRecord(data.career.playoff)}
            detail={`${formatPct(data.career.playoffWinningPercentage)} · ${data.career.playoffAppearances} appearances · ${data.career.missedPlayoffs} missed`}
          />
          <StatCard
            label="Points"
            value={data.career.pointsFor.toFixed(1)}
            detail={
              data.career.pointsPerGame != null
                ? `${data.career.pointsPerGame.toFixed(1)} PPG`
                : undefined
            }
          />
        </div>
        <p className="text-sm text-(--text-secondary)">
          Titles: {data.career.championships} · Runner-up: {data.career.runnerUpFinishes} ·
          Seasons: {data.career.seasons}
        </p>
      </section>

      <section className="space-y-3">
        <SectionHeader
          title="Year-by-year"
          description="Finish is only Champion / Runner-up when bracket data supports it — no invented placements."
        />
        {data.seasonHistory.length === 0 ? (
          <EmptyState
            title="No season history"
            description="No scored games or membership snapshots were found for this manager."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-(--border)">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">Season-by-season results</caption>
              <thead className="border-b border-(--border) text-(--text-secondary)">
                <tr>
                  <th className="px-3 py-2 font-medium">Season</th>
                  <th className="px-3 py-2 font-medium">Record</th>
                  <th className="px-3 py-2 font-medium">Result</th>
                  <th className="px-3 py-2 font-medium">Team name</th>
                </tr>
              </thead>
              <tbody>
                {data.seasonHistory.map((row) => {
                  const seasonSegment = row.season ?? row.leagueSeasonId;
                  return (
                    <tr key={row.leagueSeasonId} className="border-b border-(--border)">
                      <td className="px-3 py-2 font-medium">
                        <Link to={`/leagues/${leagueId}/seasons/${seasonSegment}`}>
                          {row.season ?? row.leagueSeasonId}
                        </Link>
                      </td>
                      <td className="px-3 py-2">{formatRecord(row.record)}</td>
                      <td className="px-3 py-2">{finishLabel(row)}</td>
                      <td className="px-3 py-2 text-(--text-secondary)">
                        {row.teamName ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {hasNameChanges(data) ? (
        <section className="space-y-2">
          <h3 className="font-semibold text-(--text-primary)">Historical names</h3>
          <ul className="space-y-1 text-sm text-(--text-secondary)">
            {data.nameHistory.map((snap) => (
              <li key={`${snap.leagueSeasonId}-${snap.role}`}>
                {snap.season}: {snap.displayName ?? "—"}
                {snap.teamName ? ` · ${snap.teamName}` : ""}
                {snap.role === "co_owner" ? " (co-owner)" : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <SectionHeader
          title="H2H preview"
          description="Lightweight preview — full rivalry scoring arrives in a later phase."
        />
        <H2hList title="Most played" items={data.h2hPreview.mostPlayed} />
        <H2hList title="Closest series" items={data.h2hPreview.closest} />
        <H2hList title="Playoff opponents" items={data.h2hPreview.playoffOpponents} />
        <Link
          to={`/leagues/${leagueId}/h2h`}
          className="min-h-touch inline-flex items-center font-medium"
        >
          Open full H2H / Rivalries
        </Link>
      </section>

      <section className="space-y-3">
        <SectionHeader
          title="Most rostered players"
          description="Top 3 by how many season roster snapshots included the player in this league. Snapshot counts only — not continuous ownership."
        />
        {data.mostRosteredPlayers.length === 0 ? (
          <EmptyState
            title="No roster history"
            description="No players were found on this manager’s season roster snapshots."
          />
        ) : (
          <ol className="space-y-2">
            {data.mostRosteredPlayers.map((player, index) => (
              <li
                key={player.playerId}
                className="flex items-center justify-between gap-3 rounded-md border border-(--border) bg-(--surface) px-4 py-3"
              >
                <div>
                  <p className="font-medium">
                    <span className="mr-2 text-(--text-secondary)">#{index + 1}</span>
                    {player.fullName ?? player.playerId}
                  </p>
                  <p className="text-sm text-(--text-secondary)">
                    {[player.position, player.team].filter(Boolean).join(" · ") ||
                      "Details unavailable"}
                  </p>
                </div>
                <Badge tone="accent">
                  {player.seasonCount} season{player.seasonCount === 1 ? "" : "s"}
                </Badge>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function hasNameChanges(data: ManagerProfileResponse): boolean {
  const names = new Set(
    data.nameHistory.map((s) => `${s.displayName ?? ""}|${s.teamName ?? ""}`),
  );
  return names.size > 1;
}

function H2hList({
  title,
  items,
}: {
  title: string;
  items: ManagerProfileResponse["h2hPreview"]["mostPlayed"];
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-(--text-primary)">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-(--text-secondary)">None yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={`${item.managerAId}-${item.managerBId}-${title}`}
              className="rounded-md border border-(--border) bg-(--surface) px-3 py-2 text-sm"
            >
              vs {item.displayNameB ?? item.managerBId} · {item.games} games ·{" "}
              {item.winsForA}-{item.winsForB}
              {item.ties > 0 ? `-${item.ties}` : ""}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
