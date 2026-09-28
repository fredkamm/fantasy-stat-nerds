import { useState } from "react";
import { Link } from "react-router";
import type {
  DraftedPlayerStatDto,
  ManagerDraftHistoryDto,
} from "../../../shared/api/draft";
import type { ManagerFirstRoundDraft } from "../../../shared/api/managerProfile";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import {
  formatFirstRoundPick,
  NO_FIRST_ROUND_PICK_LABEL,
} from "../../lib/format/draftPick";
import { managerTitle } from "../../lib/format/managerIdentity";
import { playerDisplayName, playerMetaLabel } from "../../lib/format/playerName";
import { formatSeasonSpan } from "../../lib/format/seasons";
import { Badge } from "../ui/Badge";
import { ManagerAvatar } from "./ManagerAvatar";

const PREVIEW_COUNT = 3;

export function ManagerDraftHistoryCard({
  leagueId,
  row,
  card,
  dynasty = false,
}: {
  leagueId: string;
  row: ManagerDraftHistoryDto;
  card: DirectoryManagerCard | undefined;
  dynasty?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const title = managerTitle(row.manager);
  const managerId = row.manager.managerId;
  const players = row.mostFrequentlyDraftedPlayers;
  const top = players[0];
  const visible = expanded ? players : players.slice(0, PREVIEW_COUNT);
  const hiddenCount = Math.max(0, players.length - PREVIEW_COUNT);
  const firstRoundDrafts = row.firstRoundDrafts ?? [];
  const previewDrafts = draftsInRecentYears(firstRoundDrafts, PREVIEW_COUNT);

  return (
    <article className="shadow-soft space-y-3 rounded-lg border border-(--border) bg-(--surface) p-3 sm:p-4">
      <div className="flex items-start gap-3">
        {managerId ? (
          <Link
            to={`/leagues/${leagueId}/managers/${managerId}`}
            className="relative z-10 flex min-w-0 flex-1 items-center gap-3 rounded-md transition hover:opacity-90"
            aria-label={`Open ${title} profile`}
          >
            <ManagerAvatar
              url={card?.avatarUrl}
              displayName={row.manager.displayName}
              username={row.manager.username}
              size="sm"
            />
            <div className="min-w-0">
              <p className="font-display truncate font-semibold text-(--text-primary)">
                {title}
              </p>
              <p className="truncate text-xs text-(--text-secondary)">
                {countLabel(row.seasonsInLeague, "season")} in league
              </p>
            </div>
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <ManagerAvatar
              url={card?.avatarUrl}
              displayName={row.manager.displayName}
              username={row.manager.username}
              size="sm"
            />
            <div className="min-w-0">
              <p className="font-display truncate font-semibold text-(--text-primary)">
                {title}
              </p>
              <p className="truncate text-xs text-(--text-secondary)">
                {countLabel(row.seasonsInLeague, "season")} in league
              </p>
            </div>
          </div>
        )}

        {dynasty ? null : (
          <div className="shrink-0 text-right">
            <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              Top repeat
            </p>
            <p className="font-stat text-xl leading-none font-semibold text-(--accent)">
              {top ? `×${top.timesDrafted}` : "—"}
            </p>
          </div>
        )}
      </div>

      {dynasty ? (
        <DynastyFirstRoundPreview
          leagueId={leagueId}
          managerId={managerId}
          drafts={previewDrafts}
          empty={firstRoundDrafts.length === 0}
        />
      ) : players.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-(--border) bg-(--surface-elevated)">
          <ol className="divide-y divide-(--border)">
            {visible.map((player, index) => (
              <LoyaltyPlayerRow key={player.playerId} player={player} rank={index + 1} />
            ))}
          </ol>
          {hiddenCount > 0 ? (
            <div className="border-t border-(--border) px-3 py-2">
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="text-sm font-medium text-(--accent) transition hover:opacity-80"
              >
                {expanded
                  ? "Show less"
                  : `Show ${hiddenCount} more drafted ${hiddenCount === 1 ? "player" : "players"}`}
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-(--border) px-3 py-2.5 text-sm text-(--text-secondary)">
          No repeat draft history yet.
        </p>
      )}
    </article>
  );
}

function draftsInRecentYears(
  drafts: ManagerFirstRoundDraft[],
  yearCount: number,
): ManagerFirstRoundDraft[] {
  const years: string[] = [];
  for (const draft of drafts) {
    const year = draft.season ?? draft.leagueSeasonId ?? draft.draftId;
    if (!years.includes(year)) years.push(year);
    if (years.length === yearCount) break;
  }
  const keep = new Set(years);
  return drafts.filter((draft) =>
    keep.has(draft.season ?? draft.leagueSeasonId ?? draft.draftId),
  );
}

function DynastyFirstRoundPreview({
  leagueId,
  managerId,
  drafts,
  empty,
}: {
  leagueId: string;
  managerId: string | null;
  drafts: ManagerFirstRoundDraft[];
  empty: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-(--border) bg-(--surface-elevated)">
      {empty ? (
        <p className="px-3 py-2.5 text-sm text-(--text-secondary)">
          No first-round history yet.
        </p>
      ) : (
        <ul className="divide-y divide-(--border)">
          {drafts.map((draft) => (
            <li key={draft.draftId} className="px-3 py-2.5">
              <FirstRoundYear draft={draft} allDrafts={drafts} />
            </li>
          ))}
        </ul>
      )}
      {managerId ? (
        <div className="border-t border-(--border) px-3 py-2">
          <Link
            to={`/leagues/${leagueId}/managers/${managerId}?tab=draft`}
            className="text-sm font-medium text-(--accent) transition hover:opacity-80"
          >
            View more
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function FirstRoundYear({
  draft,
  allDrafts,
}: {
  draft: ManagerFirstRoundDraft;
  allDrafts: ManagerFirstRoundDraft[];
}) {
  const year = draft.season ?? draft.leagueSeasonId ?? draft.draftId;
  const duplicates =
    draft.season != null &&
    allDrafts.filter((row) => row.season === draft.season).length > 1;

  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="w-14 shrink-0 pt-0.5">
        <p className="font-display text-base leading-none font-semibold text-(--text-primary) tabular-nums">
          {year}
        </p>
        {duplicates && draft.draftType ? (
          <p className="mt-1 text-[0.65rem] font-semibold tracking-wide text-(--text-secondary) uppercase">
            {draft.draftType}
          </p>
        ) : null}
      </div>
      {draft.picks.length === 0 ? (
        <Badge tone="neutral">{NO_FIRST_ROUND_PICK_LABEL}</Badge>
      ) : (
        <ul className="flex min-w-0 flex-1 scrollbar-none gap-4 overflow-x-auto">
          {draft.picks.map((pick, index) => (
            <li
              key={`${pick.playerId ?? "none"}-${pick.pickNo ?? index}`}
              className="w-36 shrink-0"
            >
              <p className="truncate text-sm font-semibold text-(--text-primary)">
                <span className="font-stat mr-2 text-(--accent)">
                  {formatFirstRoundPick(pick)}
                </span>
                {playerDisplayName(pick.fullName, pick.playerId)}
              </p>
              <p className="truncate text-xs text-(--text-secondary)">
                {playerMetaLabel(pick)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LoyaltyPlayerRow({
  player,
  rank,
}: {
  player: DraftedPlayerStatDto;
  rank: number;
}) {
  const meta = [player.position, formatSeasonSpan(player.seasons)]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <span className="font-stat w-4 shrink-0 text-sm text-(--text-secondary)">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-(--text-primary)">
          {playerDisplayName(player.fullName, player.playerId)}
        </p>
        {meta ? <p className="truncate text-xs text-(--text-secondary)">{meta}</p> : null}
      </div>
      <span className="font-stat shrink-0 text-sm font-semibold text-(--text-primary)">
        {player.timesDrafted}
      </span>
    </li>
  );
}
