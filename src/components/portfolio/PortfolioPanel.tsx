import { ChevronDown, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import type { PortfolioShare } from "../../../shared/api/portfolio";
import { cn } from "../../lib/cn";
import { centerTabScrollLeft } from "../layout/centerTabScrollLeft";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { Pagination } from "../ui/Pagination";
import { Select } from "../ui/Select";

type SortKey = "shares" | "name" | "position";

const PAGE_SIZE = 25;

const MIN_SHARE_OPTIONS = [
  { value: "1", label: "Shares 1+" },
  { value: "2", label: "Shares 2+" },
  { value: "3", label: "Shares 3+" },
  { value: "4", label: "Shares 4+" },
];

const SORT_OPTIONS = [
  { value: "shares", label: "Most shares" },
  { value: "name", label: "Player name" },
  { value: "position", label: "Position" },
] as const satisfies ReadonlyArray<{ value: SortKey; label: string }>;

function isSortKey(value: string): value is SortKey {
  return value === "shares" || value === "name" || value === "position";
}

/** Fantasy-relevant order first; anything else falls back to alphabetical. */
const POSITION_ORDER = ["QB", "RB", "WR", "TE", "K", "DEF"];

const POSITION_TONE_CLASS: Record<string, string> = {
  QB: "bg-(--accent-soft) text-(--accent)",
  RB: "bg-(--success-soft) text-(--success)",
  WR: "bg-(--info-soft) text-(--info)",
  TE: "bg-(--warning-soft) text-(--warning)",
  neutral: "bg-(--surface-elevated) text-(--text-secondary)",
};

type PositionOption = {
  value: string;
  label: string;
  count: number;
};

type EdgeFade = { start: boolean; end: boolean };

function PositionTabs({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: PositionOption[];
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const landed = useRef(true);
  const [edges, setEdges] = useState<EdgeFade>({ start: false, end: false });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const updateEdges = () => {
      const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      setEdges({
        start: scroller.scrollLeft > 2,
        end: max - scroller.scrollLeft > 2,
      });
    };

    scroller.addEventListener("scroll", updateEdges, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateEdges);
    observer?.observe(scroller);

    const active = scroller.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (active) {
      const left = centerTabScrollLeft(scroller, active);
      const reduceMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const behavior: ScrollBehavior =
        landed.current || reduceMotion ? "auto" : "smooth";
      landed.current = false;
      if (typeof scroller.scrollTo === "function") {
        scroller.scrollTo({ left, behavior });
      } else {
        scroller.scrollLeft = left;
      }
    }
    updateEdges();

    return () => {
      scroller.removeEventListener("scroll", updateEdges);
      observer?.disconnect();
    };
  }, [value, options]);

  return (
    <nav aria-label="Position" className="relative -mx-4 border-b border-(--border)">
      <div
        ref={scrollerRef}
        className="flex touch-manipulation scrollbar-none gap-5.5 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4"
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              className={cn(
                "min-h-touch inline-flex shrink-0 items-center gap-1.5 border-b-2 px-0 text-sm font-semibold whitespace-nowrap",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--focus-ring)",
                selected
                  ? "border-(--accent) text-(--text-primary)"
                  : "border-transparent text-(--text-secondary)",
              )}
              onClick={() => onChange(option.value)}
            >
              {option.label}
              <span className="font-stat text-xs">{option.count}</span>
            </button>
          );
        })}
      </div>
      {edges.start ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-(--background) to-transparent"
        />
      ) : null}
      {edges.end ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-(--background) to-transparent"
        />
      ) : null}
    </nav>
  );
}

type PortfolioPanelProps = {
  leaguesDiscovered: number;
  coverageDisclosure: string | null;
  shares: PortfolioShare[];
};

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
  const inventorySummary = `${shares.length} players across ${leaguesDiscovered} leagues`;
  const status = filtersActive
    ? `${filtered.length} of ${shares.length} players`
    : inventorySummary;
  const rangeSummary =
    filtered.length === 0
      ? undefined
      : `${start + 1}-${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} players`;

  return (
    <section className="space-y-3" aria-labelledby="portfolio-heading">
      <div className="space-y-1">
        <h2 id="portfolio-heading" className="font-display text-xl font-semibold">
          Current player portfolio
        </h2>
        {coverageDisclosure ? (
          <p className="text-sm text-(--warning)" role="status">
            {coverageDisclosure}
          </p>
        ) : null}
        <p className="text-sm text-(--text-secondary)" role="status">
          {status}
        </p>
      </div>

      <div className="space-y-2">
        <PositionTabs
          value={position}
          onChange={(value) => {
            setPosition(value);
            resetView();
          }}
          options={positionOptions}
        />
        <div className="grid grid-cols-2 gap-2">
          <Select
            label="Minimum shares"
            labelHidden
            value={minShares}
            options={MIN_SHARE_OPTIONS}
            onChange={(value) => {
              setMinShares(value);
              resetView();
            }}
            triggerClassName="min-h-10 px-3 shadow-none"
          />
          <Select
            label="Sort"
            labelHidden
            value={sort}
            options={[...SORT_OPTIONS]}
            onChange={(value) => {
              if (!isSortKey(value)) return;
              setSort(value);
              resetView();
            }}
            triggerClassName="min-h-10 px-3 shadow-none"
          />
        </div>
      </div>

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
          <ul className="shadow-soft divide-y divide-(--border) overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
            {paged.map((share) => (
              <li key={share.playerId}>
                <PortfolioPlayerRow
                  share={share}
                  leaguesDiscovered={leaguesDiscovered}
                  expanded={expandedPlayerId === share.playerId}
                  onToggle={() => toggleExpanded(share.playerId)}
                />
              </li>
            ))}
          </ul>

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

function PortfolioPlayerRow({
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
  const name = playerLabel(share);
  const pct =
    share.portfolioPercentage == null
      ? "—"
      : `${Math.round(share.portfolioPercentage * 100)}%`;

  return (
    <article className="group">
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={`Leagues for ${name}`}
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-3 py-2 text-left transition hover:bg-(--surface-elevated) sm:gap-2.5 sm:px-4"
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="truncate font-semibold text-(--text-primary)">{name}</span>
          {share.position ? (
            <span
              className={cn(
                "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm px-1 text-[10px] leading-none font-semibold",
                POSITION_TONE_CLASS[share.position] ?? POSITION_TONE_CLASS.neutral,
              )}
            >
              {share.position}
            </span>
          ) : null}
          {share.team ? (
            <span className="font-stat shrink-0 text-xs text-(--text-secondary)">
              {share.team}
            </span>
          ) : null}
          {share.metadataMissing ? <Badge tone="warning">Metadata missing</Badge> : null}
        </div>

        <div className="flex shrink-0 items-baseline gap-1.5">
          <span className="font-stat text-xs font-medium text-(--text-primary)">
            <span className="font-semibold">{share.shareCount}</span>
            <span className="text-(--text-secondary)">/{leaguesDiscovered}</span>
          </span>
          <span className="font-stat text-[11px] text-(--text-secondary)">{pct}</span>
        </div>

        <span
          className="flex size-6 shrink-0 items-center justify-center text-(--text-secondary) transition group-hover:text-(--accent)"
          aria-hidden
        >
          <ChevronDown
            className={cn("size-4 transition-transform", expanded && "rotate-180")}
          />
        </span>
      </button>

      {expanded ? (
        <div className="border-t border-(--border) px-3 py-2 sm:px-4">
          <LeagueLinkList leagues={share.leagues} />
        </div>
      ) : null}
    </article>
  );
}

function LeagueLinkList({ leagues }: { leagues: PortfolioShare["leagues"] }) {
  const sorted = [...leagues].sort((a, b) =>
    (a.name ?? a.leagueSeasonId).localeCompare(b.name ?? b.leagueSeasonId),
  );

  return (
    <ul className="divide-y divide-(--border)">
      {sorted.map((league) => {
        const label = league.name ?? league.leagueSeasonId;
        return (
          <li key={league.leagueSeasonId}>
            <Link
              to={`/leagues/${league.leagueSeasonId}`}
              className="relative z-10 flex min-h-10 items-center gap-2 py-1.5 text-sm transition hover:text-(--accent)"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-(--text-primary)">
                {label}
              </span>
              <ChevronRight
                aria-hidden
                className="size-3.5 shrink-0 text-(--text-secondary)"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
