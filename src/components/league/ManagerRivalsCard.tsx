import { useState } from "react";
import { Swords } from "lucide-react";
import { Link } from "react-router";
import type { RivalryPreview } from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import { formatRecord } from "../../lib/format/record";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { ManagerName } from "./ManagerName";

type RivalView = "mostPlayed" | "closest" | "playoffOpponents";

export function ManagerRivalsCard({
  leagueId,
  managerId,
  preview: groups,
  open,
  onToggle,
}: {
  leagueId: string;
  managerId: string;
  preview: {
    mostPlayed: RivalryPreview[];
    closest: RivalryPreview[];
    playoffOpponents: RivalryPreview[];
  };
  open: boolean;
  onToggle: () => void;
}) {
  const [view, setView] = useState<RivalView>("mostPlayed");
  const top = groups.mostPlayed[0];
  const collapsedPreview = top
    ? `vs ${top.displayNameB ?? top.managerBId} · ${countLabel(top.games, "game")} · ${formatRecord({ wins: top.winsForA, losses: top.winsForB, ties: top.ties })}`
    : "No series yet.";
  const rows = groups[view];

  return (
    <CollapsibleCard
      id="rivals"
      title="Rivals"
      icon={Swords}
      iconTone="accent"
      open={open}
      onToggle={onToggle}
      preview={collapsedPreview}
    >
      <div className="space-y-4 pt-4">
        <ChipToggleGroup
          label="Rival lists"
          value={view}
          onChange={(value) => setView(value as RivalView)}
          options={[
            { value: "mostPlayed", label: "Most played", count: groups.mostPlayed.length },
            { value: "closest", label: "Closest", count: groups.closest.length },
            {
              value: "playoffOpponents",
              label: "Playoff",
              count: groups.playoffOpponents.length,
            },
          ]}
        />
        {rows.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">None yet.</p>
        ) : (
          <ul className="divide-y divide-(--border)">
            {rows.map((item) => (
              <li
                key={`${item.managerAId}-${item.managerBId}-${view}`}
                className="flex items-center justify-between gap-3 py-3"
              >
                <p className="min-w-0 font-medium text-(--text-primary)">
                  <ManagerName
                    leagueId={leagueId}
                    managerId={item.managerBId}
                    displayName={item.displayNameB}
                    username={null}
                  />
                </p>
                <p className="shrink-0 text-right font-mono text-sm tabular-nums text-(--text-secondary)">
                  {countLabel(item.games, "game")} ·{" "}
                  {formatRecord({
                    wins: item.winsForA,
                    losses: item.winsForB,
                    ties: item.ties,
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Link
          to={`/leagues/${leagueId}/h2h?managerA=${encodeURIComponent(managerId)}`}
          className="min-h-touch inline-flex items-center text-sm font-medium"
        >
          Open H2H / Rivalries
        </Link>
      </div>
    </CollapsibleCard>
  );
}
