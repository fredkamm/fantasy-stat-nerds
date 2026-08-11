import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { PortfolioShare } from "../../../shared/api/portfolio";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ResponsiveTable } from "../ui/ResponsiveTable";
import { Select } from "../ui/Select";
import { StatCard } from "../ui/StatCard";

type SortKey = "shares" | "name" | "position";

type PortfolioPanelProps = {
  leaguesDiscovered: number;
  uniquePlayers: number;
  leaguesWithRoster: number;
  coverageDisclosure: string | null;
  shares: PortfolioShare[];
  leagueOptions: Array<{ value: string; label: string }>;
};

function formatPct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 1000) / 10}%`;
}

function playerLabel(share: PortfolioShare): string {
  return share.fullName ?? `Player ${share.playerId}`;
}

export function PortfolioPanel({
  leaguesDiscovered,
  uniquePlayers,
  leaguesWithRoster,
  coverageDisclosure,
  shares,
  leagueOptions,
}: PortfolioPanelProps) {
  const [position, setPosition] = useState("all");
  const [minShares, setMinShares] = useState("1");
  const [leagueFilter, setLeagueFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("shares");

  const positions = useMemo(() => {
    const set = new Set<string>();
    for (const share of shares) {
      if (share.position) set.add(share.position);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [shares]);

  const filtered = useMemo(() => {
    const min = Number(minShares) || 1;
    let list = shares.filter((share) => share.shareCount >= min);
    if (position !== "all") {
      list = list.filter((share) => share.position === position);
    }
    if (leagueFilter !== "all") {
      list = list.filter((share) =>
        share.leagues.some((league) => league.leagueSeasonId === leagueFilter),
      );
    }
    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sort === "shares") {
        if (b.shareCount !== a.shareCount) return b.shareCount - a.shareCount;
        return playerLabel(a).localeCompare(playerLabel(b));
      }
      if (sort === "position") {
        const posCmp = (a.position ?? "ZZZ").localeCompare(b.position ?? "ZZZ");
        if (posCmp !== 0) return posCmp;
        return playerLabel(a).localeCompare(playerLabel(b));
      }
      return playerLabel(a).localeCompare(playerLabel(b));
    });
    return sorted;
  }, [shares, position, minShares, leagueFilter, sort]);

  return (
    <section className="space-y-4" aria-labelledby="portfolio-heading">
      <div className="space-y-1">
        <h2 id="portfolio-heading" className="font-display text-xl font-semibold">
          Current player portfolio
        </h2>
        <p className="text-sm text-(--text-secondary)">
          Current roster ownership across discovered leagues — not historical shares. One
          league counts as one share.
        </p>
        {coverageDisclosure ? (
          <p className="text-sm text-(--warning)" role="status">
            {coverageDisclosure}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Current leagues" value={String(leaguesDiscovered)} />
        <StatCard
          label="Unique players"
          value={String(uniquePlayers)}
          detail={`${leaguesWithRoster} leagues with your roster`}
        />
        <StatCard
          label="Scope"
          value="Current"
          detail="Not career ownership"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Position"
          value={position}
          onChange={(event) => setPosition(event.target.value)}
          options={[
            { value: "all", label: "All positions" },
            ...positions.map((pos) => ({ value: pos, label: pos })),
          ]}
        />
        <Select
          label="Minimum shares"
          value={minShares}
          onChange={(event) => setMinShares(event.target.value)}
          options={[
            { value: "1", label: "1+" },
            { value: "2", label: "2+" },
            { value: "3", label: "3+" },
            { value: "4", label: "4+" },
          ]}
        />
        <Select
          label="League"
          value={leagueFilter}
          onChange={(event) => setLeagueFilter(event.target.value)}
          options={[{ value: "all", label: "All leagues" }, ...leagueOptions]}
        />
        <Select
          label="Sort by"
          value={sort}
          onChange={(event) => setSort(event.target.value as SortKey)}
          options={[
            { value: "shares", label: "Most shares" },
            { value: "name", label: "Player name" },
            { value: "position", label: "Position" },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No players match"
          description="Try clearing filters, or this user may not own a roster in the loaded leagues."
        />
      ) : (
        <>
          <ul className="grid gap-3 md:hidden">
            {filtered.map((share) => (
              <li key={share.playerId}>
                <PortfolioPlayerCard share={share} leaguesDiscovered={leaguesDiscovered} />
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <ResponsiveTable caption="Current player portfolio shares">
              <thead>
                <tr className="border-b border-(--border) text-(--text-secondary)">
                  <th className="px-3 py-2 font-medium">Player</th>
                  <th className="px-3 py-2 font-medium">Pos</th>
                  <th className="px-3 py-2 font-medium">NFL</th>
                  <th className="px-3 py-2 font-medium">Shares</th>
                  <th className="px-3 py-2 font-medium">%</th>
                  <th className="px-3 py-2 font-medium">Leagues</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((share) => (
                  <tr key={share.playerId} className="border-b border-(--border)">
                    <td className="px-3 py-2">
                      <span className="font-medium text-(--text-primary)">
                        {playerLabel(share)}
                      </span>
                      {share.metadataMissing ? (
                        <span className="ml-2 inline-flex">
                          <Badge tone="warning">Metadata missing</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">{share.position ?? "—"}</td>
                    <td className="px-3 py-2">{share.team ?? "—"}</td>
                    <td className="px-3 py-2">
                      {share.shareCount} of {leaguesDiscovered}
                    </td>
                    <td className="px-3 py-2">{formatPct(share.portfolioPercentage)}</td>
                    <td className="px-3 py-2">
                      <LeagueLinkList share={share} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
        </>
      )}
    </section>
  );
}

function PortfolioPlayerCard({
  share,
  leaguesDiscovered,
}: {
  share: PortfolioShare;
  leaguesDiscovered: number;
}) {
  return (
    <Card as="article" className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-(--text-primary)">
            {playerLabel(share)}
          </h3>
          <p className="text-sm text-(--text-secondary)">
            {[share.position, share.team].filter(Boolean).join(" · ") || "Details unavailable"}
          </p>
        </div>
        <Badge tone="accent">
          {share.shareCount}/{leaguesDiscovered}
        </Badge>
      </div>
      <p className="text-sm text-(--text-secondary)">
        {share.shareCount} shares · {formatPct(share.portfolioPercentage)} of discovered leagues
      </p>
      {share.metadataMissing ? <Badge tone="warning">Metadata missing</Badge> : null}
      <LeagueLinkList share={share} />
    </Card>
  );
}

function LeagueLinkList({ share }: { share: PortfolioShare }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {share.leagues.map((league) => (
        <li key={league.leagueSeasonId}>
          <Link
            to={`/leagues/${league.leagueSeasonId}`}
            className="min-h-touch inline-flex items-center font-medium"
          >
            {league.name ?? league.leagueSeasonId}
          </Link>
        </li>
      ))}
    </ul>
  );
}
