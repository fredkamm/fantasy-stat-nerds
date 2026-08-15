import { useState } from "react";
import { Swords } from "lucide-react";
import { Link } from "react-router";
import type { ManagerH2hPreview } from "../../../shared/api/managerProfile";
import type { RivalryPreview } from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { cn } from "../../lib/cn";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { EmptyState } from "../ui/EmptyState";

type RivalView = "mostPlayed" | "playoffOpponents";

const VIEW_LABEL: Record<RivalView, string> = {
  mostPlayed: "Most played",
  playoffOpponents: "Playoff",
};

export function ManagerRivalsCard({
  leagueId,
  managerId,
  preview: groups,
  open,
  onToggle,
}: {
  leagueId: string;
  managerId: string;
  preview: ManagerH2hPreview;
  open: boolean;
  onToggle: () => void;
}) {
  const [view, setView] = useState<RivalView>("mostPlayed");
  const top = groups.mostPlayed[0];
  const collapsedPreview = top
    ? `vs ${managerLabel({ displayName: top.displayNameB, managerId: top.managerBId })} · ${countLabel(top.games, "game")} · ${formatSeries(top)}`
    : "No series yet.";
  const rows = groups[view];
  const featured = rows[0] ?? null;
  const rest = rows.slice(1);
  const best = groups.bestRecord;
  const worst =
    groups.worstRecord && groups.worstRecord.managerBId !== best?.managerBId
      ? groups.worstRecord
      : null;
  const gamesNote =
    view === "playoffOpponents"
      ? "*Playoff games only."
      : "*Regular-season games, not including playoffs.";

  return (
    <CollapsibleCard
      id="rivals"
      title="Rivals"
      icon={Swords}
      iconTone="warning"
      open={open}
      onToggle={onToggle}
      preview={collapsedPreview}
      subtitle={view === "playoffOpponents" ? "Playoff games" : "Regular-season H2H"}
    >
      <div className="space-y-4 pt-4">
        {view !== "playoffOpponents" && (best || worst) ? (
          <div className={cn("grid gap-2", best && worst ? "grid-cols-2" : "grid-cols-1")}>
            {best ? (
              <ExtremeTile
                leagueId={leagueId}
                managerId={managerId}
                item={best}
                kicker="Best"
              />
            ) : null}
            {worst ? (
              <ExtremeTile
                leagueId={leagueId}
                managerId={managerId}
                item={worst}
                kicker="Worst"
              />
            ) : null}
          </div>
        ) : null}
        <ChipToggleGroup
          label="Rival lists"
          value={view}
          onChange={(value) => setView(value as RivalView)}
          options={[
            { value: "mostPlayed", label: VIEW_LABEL.mostPlayed, count: groups.mostPlayed.length },
            {
              value: "playoffOpponents",
              label: VIEW_LABEL.playoffOpponents,
              count: groups.playoffOpponents.length,
            },
          ]}
        />

        {featured ? (
          <>
            <FeaturedSeries
              leagueId={leagueId}
              managerId={managerId}
              item={featured}
              kicker={VIEW_LABEL[view]}
              playoff={view === "playoffOpponents"}
            />
            {rest.length > 0 ? (
              <div>
                <ul className="divide-y divide-(--border)">
                  {rest.map((item) => (
                    <li key={`${item.managerBId}-${view}`}>
                      <SeriesRow
                        leagueId={leagueId}
                        managerId={managerId}
                        item={item}
                        playoff={view === "playoffOpponents"}
                      />
                    </li>
                  ))}
                </ul>
                <p className="pt-2 text-xs text-(--text-secondary)">{gamesNote}</p>
              </div>
            ) : (
              <p className="text-xs text-(--text-secondary)">{gamesNote}</p>
            )}
          </>
        ) : (
          <EmptyState
            title="No series yet"
            description={
              view === "playoffOpponents"
                ? "No playoff games against another manager in this league yet."
                : "Need regular-season games against another manager in this league first."
            }
          />
        )}

        <Link
          to={`/leagues/${leagueId}/h2h?managerA=${encodeURIComponent(managerId)}`}
          className="min-h-touch inline-flex items-center gap-1.5 text-sm font-semibold"
        >
          All series
          <span aria-hidden>&rarr;</span>
        </Link>
      </div>
    </CollapsibleCard>
  );
}

function ExtremeTile({
  leagueId,
  managerId,
  item,
  kicker,
}: {
  leagueId: string;
  managerId: string;
  item: RivalryPreview;
  kicker: string;
}) {
  const name = managerLabel({
    displayName: item.displayNameB,
    managerId: item.managerBId,
  });

  return (
    <Link
      to={seriesHref(leagueId, managerId, item.managerBId)}
      className="min-w-0 rounded-lg border border-(--border) bg-(--surface-elevated) p-3 transition hover:border-(--accent)"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        {kicker}
      </p>
      <p className="mt-1.5 truncate font-medium text-(--text-primary)">{name}</p>
      <p
        className={cn(
          "mt-1 font-mono text-sm font-semibold tabular-nums",
          seriesRecordClass(item),
        )}
      >
        {formatSeries(item)}
      </p>
      <p className="mt-0.5 text-xs text-(--text-secondary)">
        {countLabel(item.games, "regular-season game")}
      </p>
    </Link>
  );
}

function FeaturedSeries({
  leagueId,
  managerId,
  item,
  kicker,
  playoff,
}: {
  leagueId: string;
  managerId: string;
  item: RivalryPreview;
  kicker: string;
  playoff: boolean;
}) {
  const name = managerLabel({
    displayName: item.displayNameB,
    managerId: item.managerBId,
  });

  return (
    <Link
      to={seriesHref(leagueId, managerId, item.managerBId)}
      className="block rounded-lg border border-(--border) bg-(--surface-elevated) p-4 transition hover:border-(--accent) hover:shadow-glow"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        {kicker}
      </p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display truncate text-xl font-semibold text-(--text-primary)">{name}</p>
          <p className="mt-1 text-xs text-(--text-secondary)">
            {gamesCaption(item.games, playoff)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p
            className={cn(
              "font-display text-3xl font-semibold tabular-nums leading-none",
              seriesRecordClass(item),
            )}
          >
            {formatSeries(item)}
          </p>
        </div>
      </div>
      <SeriesBar item={item} />
    </Link>
  );
}

function SeriesRow({
  leagueId,
  managerId,
  item,
  playoff,
}: {
  leagueId: string;
  managerId: string;
  item: RivalryPreview;
  playoff: boolean;
}) {
  const name = managerLabel({
    displayName: item.displayNameB,
    managerId: item.managerBId,
  });

  return (
    <Link
      to={seriesHref(leagueId, managerId, item.managerBId)}
      className="-mx-4 flex items-center justify-between gap-3 px-4 py-3 hover:bg-(--surface-elevated) sm:-mx-5 sm:px-5"
    >
      <div className="min-w-0">
        <p className="truncate font-medium text-(--text-primary)">{name}</p>
        <p className="text-xs text-(--text-secondary)">{gamesCaption(item.games, playoff)}</p>
      </div>
      <p
        className={cn(
          "shrink-0 font-mono text-sm font-semibold tabular-nums",
          seriesRecordClass(item),
        )}
      >
        {formatSeries(item)}
      </p>
    </Link>
  );
}

function SeriesBar({ item }: { item: RivalryPreview }) {
  const decided = item.winsForA + item.winsForB;
  const share = decided > 0 ? Math.round((item.winsForA / decided) * 100) : 50;

  return (
    <div
      className="mt-3 h-1.5 overflow-hidden rounded-full bg-(--surface)"
      aria-hidden
    >
      <div className="h-full rounded-full bg-(--accent)" style={{ width: `${share}%` }} />
    </div>
  );
}

function gamesCaption(games: number, playoff: boolean): string {
  return playoff
    ? countLabel(games, "playoff game")
    : countLabel(games, "regular-season game");
}

function seriesRecordClass(item: RivalryPreview): string {
  if (item.winsForA > item.winsForB) return "text-(--success)";
  if (item.winsForA < item.winsForB) return "text-(--danger)";
  return "text-(--text-primary)";
}

function formatSeries(item: RivalryPreview): string {
  return formatRecord({
    wins: item.winsForA,
    losses: item.winsForB,
    ties: item.ties,
  });
}

function seriesHref(leagueId: string, managerA: string, managerB: string): string {
  const params = new URLSearchParams({ managerA, managerB });
  return `/leagues/${leagueId}/h2h?${params}`;
}
