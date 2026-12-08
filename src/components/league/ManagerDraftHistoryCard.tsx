import { useState } from "react";
import { Link } from "react-router";
import type {
  DraftedPlayerStatDto,
  ManagerDraftHistoryDto,
} from "../../../shared/api/draft";
import type { ManagerFirstRoundDraft } from "../../../shared/api/managerProfile";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { cn } from "../../lib/cn";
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

const linkClass = "text-sm font-medium text-(--accent) transition hover:opacity-80";

export function ManagerDraftHistoryCard({
  leagueId,
  row,
  card,
  dynasty = false,
  first = false,
  last = false,
}: {
  leagueId: string;
  row: ManagerDraftHistoryDto;
  card: DirectoryManagerCard | undefined;
  dynasty?: boolean;
  first?: boolean;
  last?: boolean;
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

  const identity = (
    <>
      <ManagerAvatar
        url={card?.avatarUrl}
        displayName={row.manager.displayName}
        username={row.manager.username}
        size="sm"
        className="mt-0.5 size-10! bg-transparent! ring-[#243141] sm:size-10!"
      />
      <div className="min-w-0">
        <span className="font-display block truncate text-[17px] font-semibold tracking-[-0.02em] text-(--text-primary)">
          {title}
        </span>
        <span className="mt-0.75 block min-w-0 truncate text-sm text-(--text-secondary)">
          {countLabel(row.seasonsInLeague, "season")} in league
        </span>
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "pt-4.5 pb-5 min-[900px]:pt-5 min-[900px]:pb-5.5",
        first ? "border-t border-[#243141]" : "border-t border-[#1c2633]",
        last && "border-b border-[#1c2633]",
      )}
    >
      <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-start gap-x-3.5 min-[900px]:gap-x-4">
        {managerId ? (
          <Link
            to={`/leagues/${leagueId}/managers/${managerId}`}
            className="col-span-2 grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-3.5 rounded-md transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring) min-[900px]:gap-x-4"
            aria-label={`Open ${title} profile`}
          >
            {identity}
          </Link>
        ) : (
          identity
        )}

        {dynasty ? null : (
          <div className="min-w-18 text-right">
            <span className="block font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] font-medium tracking-[0.12em] text-(--text-secondary) uppercase">
              Top repeat
            </span>
            <b className="font-display mt-1 block text-2xl leading-none font-bold tracking-[-0.04em] text-(--accent) tabular-nums min-[900px]:text-[26px]">
              {top ? `×${top.timesDrafted}` : "—"}
            </b>
          </div>
        )}
      </div>

      <div className="mt-3.5 ml-13.5 min-[900px]:mt-4 min-[900px]:ml-14">
        {dynasty ? (
          <DynastyFirstRoundPreview
            leagueId={leagueId}
            managerId={managerId}
            drafts={previewDrafts}
            empty={firstRoundDrafts.length === 0}
          />
        ) : players.length > 0 ? (
          <>
            <ol>
              {visible.map((player, index) => (
                <LoyaltyPlayerRow
                  key={player.playerId}
                  player={player}
                  rank={index + 1}
                  first={index === 0}
                />
              ))}
            </ol>
            {hiddenCount > 0 ? (
              <div className="border-t border-[#1c2633] pt-3">
                <button
                  type="button"
                  onClick={() => setExpanded((value) => !value)}
                  className={linkClass}
                >
                  {expanded
                    ? "Show less"
                    : `Show ${hiddenCount} more drafted ${hiddenCount === 1 ? "player" : "players"}`}
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-(--text-secondary)">No repeat draft history yet.</p>
        )}
      </div>
    </div>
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
    <div>
      {empty ? (
        <p className="text-sm text-(--text-secondary)">No first-round history yet.</p>
      ) : (
        <ul>
          {drafts.map((draft, index) => (
            <li
              key={draft.draftId}
              className={cn(
                "grid grid-cols-[56px_minmax(0,1fr)] items-start gap-x-3 border-t py-2.5",
                index === 0 ? "border-[#243141]" : "border-[#1c2633]",
              )}
            >
              <FirstRoundYear draft={draft} allDrafts={drafts} />
            </li>
          ))}
        </ul>
      )}
      {managerId ? (
        <div className="border-t border-[#1c2633] pt-3">
          <Link
            to={`/leagues/${leagueId}/managers/${managerId}?tab=draft`}
            className={linkClass}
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
    <>
      <div className="pt-px">
        <span className="font-display block text-base leading-[1.2] font-semibold tracking-[-0.02em] text-(--text-primary) tabular-nums">
          {year}
        </span>
        {duplicates && draft.draftType ? (
          <span className="mt-0.75 block font-['JetBrains_Mono',ui-monospace,monospace] text-[10px] font-medium tracking-widest text-[#76879b] uppercase">
            {draft.draftType}
          </span>
        ) : null}
      </div>
      {draft.picks.length === 0 ? (
        <Badge tone="neutral">{NO_FIRST_ROUND_PICK_LABEL}</Badge>
      ) : (
        <ul className="flex min-w-0 flex-col gap-3">
          {draft.picks.map((pick, index) => (
            <li
              key={`${pick.playerId ?? "none"}-${pick.pickNo ?? index}`}
              className="min-w-0"
            >
              <p className="flex min-w-0 items-baseline gap-2 text-[15px] leading-[1.3] font-semibold text-(--text-primary)">
                <span className="font-display shrink-0 tracking-[-0.02em] text-(--accent) tabular-nums">
                  {formatFirstRoundPick(pick)}
                </span>
                <span className="min-w-0 wrap-break-word">
                  {playerDisplayName(pick.fullName, pick.playerId)}
                </span>
              </p>
              <p className="mt-px text-[13px] leading-[1.35] text-[#76879b]">
                {playerMetaLabel(pick)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function LoyaltyPlayerRow({
  player,
  rank,
  first,
}: {
  player: DraftedPlayerStatDto;
  rank: number;
  first: boolean;
}) {
  const meta = [player.position, formatSeasonSpan(player.seasons)]
    .filter(Boolean)
    .join(" · ");

  return (
    <li
      className={cn(
        "grid grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-x-3 border-t py-2.5",
        first ? "border-[#243141]" : "border-[#1c2633]",
      )}
    >
      <span className="font-display text-[13px] font-semibold text-[#76879b] tabular-nums">
        {rank}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[15px] leading-[1.3] font-semibold text-(--text-primary)">
          {playerDisplayName(player.fullName, player.playerId)}
        </p>
        {meta ? (
          <p className="mt-px truncate text-[13px] leading-[1.35] text-[#76879b]">
            {meta}
          </p>
        ) : null}
      </div>
      <span className="font-display shrink-0 text-[15px] font-semibold tracking-[-0.02em] text-(--text-primary) tabular-nums">
        {player.timesDrafted}
      </span>
    </li>
  );
}
