import { useState } from "react";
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
import { playerDisplayName, playerMetaLabel } from "../../lib/format/playerName";
import { useLeagueSummary } from "../../lib/league/useLeagueSummary";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { EmptyState } from "../ui/EmptyState";

const DRAFT_VIEWS = {
  firstRound: { label: "1st round", subtitle: "First-round picks by draft" },
  mostRostered: { label: "Most rostered", subtitle: "Season roster snapshots" },
} as const;

type DraftView = keyof typeof DRAFT_VIEWS;

export function ManagerDraftCard({
  leagueId,
  firstRoundDrafts,
  mostRosteredPlayers,
}: {
  leagueId: string;
  firstRoundDrafts: ManagerFirstRoundDraft[];
  mostRosteredPlayers: MostRosteredPlayer[];
}) {
  const [view, setView] = useState<DraftView>("firstRound");
  const { league } = useLeagueSummary();
  const hubLabel =
    league.leagueType === "Dynasty" ? "Future pick lineage" : "Most drafted";

  return (
    <Card id="draft-panel" padded={false} className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 px-4 py-3 sm:px-5">
        <h3 className="font-display text-base font-semibold text-(--text-primary)">
          Draft
        </h3>
        <p className="shrink-0 text-sm text-(--text-secondary)">
          {DRAFT_VIEWS[view].subtitle}
        </p>
      </div>

      <div className="space-y-4 border-t border-(--border) px-4 py-4 sm:px-5">
        <ChipToggleGroup
          label="Draft views"
          value={view}
          onChange={setView}
          options={[
            {
              value: "firstRound",
              label: DRAFT_VIEWS.firstRound.label,
              count: firstRoundDrafts.length,
            },
            {
              value: "mostRostered",
              label: DRAFT_VIEWS.mostRostered.label,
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
          {hubLabel}
          <span aria-hidden>&rarr;</span>
        </Link>
      </div>
    </Card>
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
        <p className="font-display text-lg leading-none font-semibold text-(--text-primary) tabular-nums">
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
            <li key={pickKey(pick, index)} className="w-40 shrink-0 sm:w-auto sm:min-w-0">
              <StatSlot
                lead={formatFirstRoundPick(pick)}
                name={playerDisplayName(pick.fullName, pick.playerId)}
                meta={playerMetaLabel(pick)}
              />
            </li>
          ))}
        </ul>
      )}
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
    <ul className="divide-y divide-(--border)">
      {players.map((player, index) => (
        <li key={player.playerId} className="py-3 first:pt-0 last:pb-0">
          <StatSlot
            lead={`#${index + 1}`}
            name={playerDisplayName(player.fullName, player.playerId)}
            meta={`${playerMetaLabel(player)} · ${countLabel(player.seasonCount, "season")}`}
          />
        </li>
      ))}
    </ul>
  );
}

function StatSlot({ lead, name, meta }: { lead: string; name: string; meta: string }) {
  return (
    <div className="flex min-w-0 items-baseline gap-2">
      <p className="font-stat w-10 shrink-0 text-sm font-semibold text-(--accent)">
        {lead}
      </p>
      <div className="min-w-0">
        <p className="truncate font-medium text-(--text-primary)">{name}</p>
        <p className="truncate text-xs text-(--text-secondary)">{meta}</p>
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
