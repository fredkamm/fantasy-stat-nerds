import { ArrowDownUp, ChevronDown } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { Link } from "react-router";
import type { PortfolioShare } from "../../../shared/api/portfolio";
import { cn } from "../../lib/cn";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { EmptyState } from "../ui/EmptyState";
import { FilterBar } from "../ui/FilterBar";
import { Pagination } from "../ui/Pagination";
import { ResponsiveTable } from "../ui/ResponsiveTable";

type SortKey = "shares" | "name" | "position";
type BadgeTone = "neutral" | "accent" | "success" | "warning" | "info";

const PAGE_SIZE = 25;

const MIN_SHARE_OPTIONS = ["1", "2", "3", "4"];

const SORT_CYCLE: SortKey[] = ["shares", "name", "position"];

const SORT_LABEL: Record<SortKey, string> = {
  shares: "Most shares",
  name: "Player name",
  position: "Position",
};

/** Fantasy-relevant order first; anything else falls back to alphabetical. */
const POSITION_ORDER = ["QB", "RB", "WR", "TE", "K", "DEF"];

const POSITION_TONE: Record<string, BadgeTone> = {
  QB: "accent",
  RB: "success",
  WR: "info",
  TE: "warning",
};

type PortfolioPanelProps = {
  leaguesDiscovered: number;
  uniquePlayers: number;
  leaguesWithRoster: number;
  coverageDisclosure: string | null;
  shares: PortfolioShare[];
};

function formatPct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 1000) / 10}%`;
}

function playerLabel(share: PortfolioShare): string {
  return share.fullName ?? `Player ${share.playerId}`;
}

function positionRank(position: string): number {
  const index = POSITION_ORDER.indexOf(position);
  return index === -1 ? POSITION_ORDER.length : index;
}

function comparePositions(a: string, b: string): number {
  const rankCmp = positionRank(a) - positionRank(b);
  return rankCmp !== 0 ? rankCmp : a.localeCompare(b);
}

export function PortfolioPanel({
  leaguesDiscovered,
  uniquePlayers,
  leaguesWithRoster,
  coverageDisclosure,
  shares,
}: PortfolioPanelProps) {
  const [position, setPosition] = useState("all");
  const [minShares, setMinShares] = useState("1");
  const [sort, setSort] = useState<SortKey>("shares");
  const [page, setPage] = useState(1);
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null);

  /** Everything except the position facet, so position counts stay clickable. */
  const scoped = useMemo(() => {
    const min = Number(minShares) || 1;
    return shares.filter((share) => share.shareCount >= min);
  }, [shares, minShares]);

  const positionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const share of scoped) {
      const key = share.position ?? "other";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const known = [...counts.keys()]
      .filter((key) => key !== "other")
      .sort(comparePositions);
    if (counts.has("other")) known.push("other");

    return [
      { value: "all", label: "All", count: scoped.length },
      ...known.map((key) => ({
        value: key,
        label: key === "other" ? "Other" : key,
        count: counts.get(key) ?? 0,
      })),
    ];
  }, [scoped]);

  const filtered = useMemo(() => {
    const list =
      position === "all"
        ? scoped
        : scoped.filter((share) =>
            position === "other" ? share.position == null : share.position === position,
          );

    return [...list].sort((a, b) => {
      if (sort === "shares" && b.shareCount !== a.shareCount) {
        return b.shareCount - a.shareCount;
      }
      if (sort === "position") {
        const posCmp = comparePositions(a.position ?? "ZZZ", b.position ?? "ZZZ");
        if (posCmp !== 0) return posCmp;
      }
      return playerLabel(a).localeCompare(playerLabel(b));
    });
  }, [scoped, position, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * PAGE_SIZE;
  const paged = filtered.slice(start, start + PAGE_SIZE);

  /** Filters change the result set, so send the reader back to the first page. */
  function resetView() {
    setPage(1);
    setExpandedPlayerId(null);
  }

  function goToPage(next: number) {
    setPage(next);
    setExpandedPlayerId(null);
  }

  function toggleExpanded(playerId: string) {
    setExpandedPlayerId((prev) => (prev === playerId ? null : playerId));
  }

  const filtersActive = position !== "all" || minShares !== "1";
  const status = filtersActive
    ? `${filtered.length} of ${shares.length} players`
    : `${shares.length} players`;
  const rangeSummary =
    filtered.length === 0
      ? undefined
      : `${start + 1}-${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} players`;

  return (
    <section className="space-y-4" aria-labelledby="portfolio-heading">
      <div className="space-y-1">
        <h2 id="portfolio-heading" className="font-display text-xl font-semibold">
          Current player portfolio
        </h2>
        <p className="text-sm text-(--text-secondary)">
          <span className="font-mono text-(--text-primary)">{uniquePlayers}</span> unique
          players on your rosters in{" "}
          <span className="font-mono text-(--text-primary)">{leaguesWithRoster}</span> of{" "}
          <span className="font-mono text-(--text-primary)">{leaguesDiscovered}</span>{" "}
          current leagues. One league counts as one share.
        </p>
        {coverageDisclosure ? (
          <p className="text-sm text-(--warning)" role="status">
            {coverageDisclosure}
          </p>
        ) : null}
      </div>

      <FilterBar
        status={status}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSort((prev) => {
                const index = SORT_CYCLE.indexOf(prev);
                return SORT_CYCLE[(index + 1) % SORT_CYCLE.length] ?? "shares";
              });
              resetView();
            }}
          >
            <ArrowDownUp aria-hidden className="size-4 text-(--text-secondary)" />
            <span className="sr-only">Sort: </span>
            {SORT_LABEL[sort]}
          </Button>
        }
      >
        <ChipToggleGroup
          label="Position"
          value={position}
          onChange={(value) => {
            setPosition(value);
            resetView();
          }}
          options={positionOptions}
        />
        <ChipToggleGroup
          label="Minimum shares"
          value={minShares}
          onChange={(value) => {
            setMinShares(value);
            resetView();
          }}
          options={MIN_SHARE_OPTIONS.map((value) => ({ value, label: `${value}+` }))}
        />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          title="No players match"
          description="Try clearing filters, or this user may not own a roster in the loaded leagues."
          actionLabel={filtersActive ? "Clear filters" : undefined}
          onAction={
            filtersActive
              ? () => {
                  setPosition("all");
                  setMinShares("1");
                  resetView();
                }
              : undefined
          }
        />
      ) : (
        <>
          <ul className="grid gap-3 md:hidden">
            {paged.map((share) => (
              <li key={share.playerId}>
                <PortfolioPlayerCard
                  share={share}
                  leaguesDiscovered={leaguesDiscovered}
                  expanded={expandedPlayerId === share.playerId}
                  onToggle={() => toggleExpanded(share.playerId)}
                />
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <ResponsiveTable caption="Current player portfolio shares">
              <thead>
                <tr className="border-b border-(--border) text-(--text-secondary)">
                  <th className="px-3 py-2 font-medium">Player</th>
                  <th className="px-3 py-2 font-medium">Shares</th>
                  <th className="px-3 py-2 font-medium">%</th>
                  <th className="px-3 py-2 font-medium">
                    <span className="sr-only">Leagues</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.map((share) => {
                  const expanded = expandedPlayerId === share.playerId;
                  return (
                    <Fragment key={share.playerId}>
                      <tr className={cn(!expanded && "border-b border-(--border)")}>
                        <td className="px-3 py-2">
                          <PlayerIdentity share={share} />
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span className="font-mono font-medium text-(--text-primary)">
                            {share.shareCount}
                          </span>
                          <span className="text-(--text-secondary)">
                            {" "}
                            of {leaguesDiscovered}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono whitespace-nowrap">
                          {formatPct(share.portfolioPercentage)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <LeagueDisclosureButton
                            count={share.leagues.length}
                            expanded={expanded}
                            playerName={playerLabel(share)}
                            onToggle={() => toggleExpanded(share.playerId)}
                          />
                        </td>
                      </tr>
                      {expanded ? (
                        <tr className="border-b border-(--border)">
                          <td colSpan={4} className="px-3 pb-3">
                            <LeagueLinkList share={share} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </ResponsiveTable>
          </div>

          <Pagination
            label="Portfolio pages"
            page={safePage}
            pageCount={pageCount}
            onPageChange={goToPage}
            summary={rangeSummary}
          />
        </>
      )}
    </section>
  );
}

function PlayerIdentity({ share }: { share: PortfolioShare }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <span className="font-medium text-(--text-primary)">{playerLabel(share)}</span>
      {share.position ? (
        <Badge tone={POSITION_TONE[share.position] ?? "neutral"}>{share.position}</Badge>
      ) : null}
      {share.team ? (
        <span className="font-mono text-xs text-(--text-secondary)">{share.team}</span>
      ) : null}
      {share.metadataMissing ? <Badge tone="warning">Metadata missing</Badge> : null}
    </div>
  );
}

function LeagueDisclosureButton({
  count,
  expanded,
  playerName,
  onToggle,
}: {
  count: number;
  expanded: boolean;
  playerName: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={`Leagues for ${playerName}`}
      onClick={onToggle}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-sm text-(--text-secondary) transition hover:bg-(--surface-elevated) hover:text-(--text-primary)"
    >
      <span className="font-mono">{count}</span>
      {count === 1 ? "league" : "leagues"}
      <ChevronDown
        aria-hidden
        className={cn("size-4 transition-transform", expanded && "rotate-180")}
      />
    </button>
  );
}

function PortfolioPlayerCard({
  share,
  leaguesDiscovered,
  expanded,
  onToggle,
}: {
  share: PortfolioShare;
  leaguesDiscovered: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <Card as="article" className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="truncate font-semibold text-(--text-primary)">
            {playerLabel(share)}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {share.position ? (
              <Badge tone={POSITION_TONE[share.position] ?? "neutral"}>
                {share.position}
              </Badge>
            ) : null}
            {share.team ? (
              <span className="font-mono text-xs text-(--text-secondary)">
                {share.team}
              </span>
            ) : null}
            {share.metadataMissing ? (
              <Badge tone="warning">Metadata missing</Badge>
            ) : null}
          </div>
        </div>
        <Badge tone="accent">
          {share.shareCount}/{leaguesDiscovered}
        </Badge>
      </div>
      <p className="font-mono text-sm text-(--text-secondary)">
        {formatPct(share.portfolioPercentage)} of current leagues
      </p>
      <LeagueDisclosureButton
        count={share.leagues.length}
        expanded={expanded}
        playerName={playerLabel(share)}
        onToggle={onToggle}
      />
      {expanded ? <LeagueLinkList share={share} /> : null}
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
