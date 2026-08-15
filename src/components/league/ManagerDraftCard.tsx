import { useState } from "react";
import { PenLine } from "lucide-react";
import { Link } from "react-router";
import type {
  ManagerFirstRoundDraft,
  ManagerFirstRoundPick,
  MostRosteredPlayer,
} from "../../../shared/api/managerProfile";
import { cn } from "../../lib/cn";
import { countLabel } from "../../lib/format/count";
import {
  formatFirstRoundPick,
  NO_FIRST_ROUND_PICK_LABEL,
} from "../../lib/format/draftPick";
import { lastName, playerDisplayName, playerMetaLabel } from "../../lib/format/playerName";
import { Badge } from "../ui/Badge";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { EmptyState } from "../ui/EmptyState";

type DraftView = "firstRound" | "mostRostered";

const VIEW_LABEL: Record<DraftView, string> = {
  firstRound: "1st round",
  mostRostered: "Most rostered",
};

const VIEW_SUBTITLE: Record<DraftView, string> = {
  firstRound: "First-round picks by draft",
  mostRostered: "Season roster snapshots",
};

export function ManagerDraftCard({
  leagueId,
  firstRoundDrafts,
  mostRosteredPlayers,
  open,
  onToggle,
}: {
  leagueId: string;
  firstRoundDrafts: ManagerFirstRoundDraft[];
  mostRosteredPlayers: MostRosteredPlayer[];
  open: boolean;
  onToggle: () => void;
}) {
  const [view, setView] = useState<DraftView>("firstRound");

  return (
    <CollapsibleCard
      id="draft"
      title="Draft"
      icon={PenLine}
      iconTone="success"
      open={open}
      onToggle={onToggle}
      preview={collapsedPreview(firstRoundDrafts[0], mostRosteredPlayers[0])}
      subtitle={VIEW_SUBTITLE[view]}
    >
      <div className="space-y-4 pt-4">
        <ChipToggleGroup
          label="Draft views"
          value={view}
          onChange={(value) => setView(value as DraftView)}
          options={[
            {
              value: "firstRound",
              label: VIEW_LABEL.firstRound,
              count: firstRoundDrafts.length,
            },
            {
              value: "mostRostered",
              label: VIEW_LABEL.mostRostered,
              count: mostRosteredPlayers.length,
            },
          ]}
        />

        {view === "firstRound" ? (
          <FirstRoundPanel drafts={firstRoundDrafts} />
        ) : (
          <MostRosteredPanel players={mostRosteredPlayers} />
        )}

        <Link
          to={`/leagues/${leagueId}/draft`}
          className="min-h-touch inline-flex items-center gap-1.5 text-sm font-semibold"
        >
          League drafts
          <span aria-hidden>&rarr;</span>
        </Link>
      </div>
    </CollapsibleCard>
  );
}

function FirstRoundPanel({ drafts }: { drafts: ManagerFirstRoundDraft[] }) {
  if (drafts.length === 0) {
    return (
      <EmptyState
        title="No drafts yet"
        description="Need a completed draft this manager was in before first-round history shows up."
      />
    );
  }

  return (
    <ul className="divide-y divide-(--border)">
      {drafts.map((draft) => (
        <li key={draft.draftId}>
          <DraftYearRow draft={draft} allDrafts={drafts} />
        </li>
      ))}
    </ul>
  );
}

function DraftYearRow({
  draft,
  allDrafts,
}: {
  draft: ManagerFirstRoundDraft;
  allDrafts: ManagerFirstRoundDraft[];
}) {
  const identity = draftIdentity(draft, allDrafts);

  return (
    <div className="flex items-start gap-3 py-3">
      <div className="w-18 shrink-0 pt-0.5">
        <p className="font-display text-lg font-semibold leading-none tabular-nums text-(--text-primary)">
          {identity.year}
        </p>
        {identity.note ? (
          <p className="mt-1 text-[0.65rem] font-semibold tracking-wide text-(--text-secondary) uppercase">
            {identity.note}
          </p>
        ) : null}
      </div>

      {draft.picks.length === 0 ? (
        <div className="flex min-h-7 items-center">
          <Badge tone="neutral">{NO_FIRST_ROUND_PICK_LABEL}</Badge>
        </div>
      ) : (
        <ul className={slotListClass(4)}>
          {draft.picks.map((pick, index) => (
            <li key={pickKey(pick, index)}>
              <PickSlot pick={pick} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PickSlot({ pick }: { pick: ManagerFirstRoundPick }) {
  return (
    <div className="flex w-40 shrink-0 items-baseline gap-2 sm:w-auto sm:min-w-0">
      <p className="w-10 shrink-0 font-mono text-sm font-semibold tabular-nums text-(--accent)">
        {formatFirstRoundPick(pick)}
      </p>
      <div className="min-w-0">
        <p className="truncate font-medium text-(--text-primary)">
          {playerDisplayName(pick.fullName, pick.playerId)}
        </p>
        <p className="truncate text-xs text-(--text-secondary)">{playerMetaLabel(pick)}</p>
      </div>
    </div>
  );
}

function MostRosteredPanel({ players }: { players: MostRosteredPlayer[] }) {
  if (players.length === 0) {
    return (
      <EmptyState
        title="No roster history"
        description="Need season roster snapshots before most-rostered players show up."
      />
    );
  }

  return (
    <ul className={slotListClass(5)}>
      {players.map((player, index) => (
        <li key={player.playerId}>
          <RosteredSlot player={player} rank={index + 1} />
        </li>
      ))}
    </ul>
  );
}

function RosteredSlot({
  player,
  rank,
}: {
  player: MostRosteredPlayer;
  rank: number;
}) {
  return (
    <div className="flex w-40 shrink-0 items-baseline gap-2 sm:w-auto sm:min-w-0">
      <p className="w-10 shrink-0 font-mono text-sm font-semibold tabular-nums text-(--accent)">
        #{rank}
      </p>
      <div className="min-w-0">
        <p className="truncate font-medium text-(--text-primary)">
          {playerDisplayName(player.fullName, player.playerId)}
        </p>
        <p className="truncate text-xs text-(--text-secondary)">
          {playerMetaLabel(player)} · {countLabel(player.seasonCount, "season")}
        </p>
      </div>
    </div>
  );
}

function slotListClass(columns: 4 | 5): string {
  return cn(
    "flex min-w-0 flex-1 gap-4 overflow-x-auto scrollbar-none sm:grid sm:overflow-visible",
    columns === 4 ? "sm:grid-cols-4" : "sm:grid-cols-5",
  );
}

function collapsedPreview(
  latest: ManagerFirstRoundDraft | undefined,
  top: MostRosteredPlayer | undefined,
): string {
  if (latest) {
    const season = draftIdentity(latest).year;
    if (latest.picks.length === 0) return `${season} · ${NO_FIRST_ROUND_PICK_LABEL}`;
    const slots = latest.picks.map((pick) => formatFirstRoundPick(pick)).join(" · ");
    const names = latest.picks
      .map((pick) => lastName(pick.fullName))
      .filter(Boolean)
      .join(" · ");
    return names ? `${season} · ${slots} · ${names}` : `${season} · ${slots}`;
  }
  if (top) {
    return `${playerDisplayName(top.fullName, top.playerId)} · ${countLabel(top.seasonCount, "season")}`;
  }
  return "No draft history yet.";
}

function draftIdentity(
  draft: ManagerFirstRoundDraft,
  allDrafts: ManagerFirstRoundDraft[] = [],
): { year: string; note: string | null } {
  const year = draft.season ?? draft.leagueSeasonId ?? draft.draftId;
  const duplicates =
    draft.season != null &&
    allDrafts.filter((row) => row.season === draft.season).length > 1;
  return {
    year,
    note: duplicates ? draft.draftType : null,
  };
}

function pickKey(pick: ManagerFirstRoundPick, index: number): string {
  return `${pick.playerId ?? "none"}-${pick.pickNo ?? pick.draftSlot ?? index}`;
}
