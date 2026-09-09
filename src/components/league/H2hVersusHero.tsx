import { ArrowLeftRight } from "lucide-react";
import type { RivalryScoreDto } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { formatRecord } from "../../lib/format/record";
import type { H2hVersusSide } from "../../lib/h2h/versusSideFromCard";
import type { SelectOption } from "../ui/Select";
import { ManagerPicker } from "./ManagerPicker";

export function H2hVersusHero({
  managerA,
  managerB,
  managerAId,
  managerBId,
  options,
  onChangeA,
  onChangeB,
  onSwap,
  winsForA,
  winsForB,
  ties,
  rivalry,
}: {
  managerA: H2hVersusSide | null;
  managerB: H2hVersusSide | null;
  managerAId: string;
  managerBId: string;
  options: SelectOption[];
  onChangeA: (value: string) => void;
  onChangeB: (value: string) => void;
  onSwap: () => void;
  winsForA?: number;
  winsForB?: number;
  ties?: number;
  rivalry?: RivalryScoreDto | null;
}) {
  const hasRecord = winsForA != null && winsForB != null && ties != null;
  const decided = hasRecord ? winsForA + winsForB : 0;
  const share = decided > 0 ? Math.round((winsForA! / decided) * 100) : 50;
  const recordClass =
    !hasRecord || winsForA === winsForB
      ? "text-(--text-primary)"
      : winsForA! > winsForB!
        ? "text-(--success)"
        : "text-(--danger)";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
        <ManagerPicker
          id="manager-a"
          label="Manager A"
          align="left"
          className="min-w-0"
          stackWhenTight
          manager={managerA}
          value={managerAId}
          options={options.filter((option) => option.value !== managerBId)}
          onChange={onChangeA}
        />
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <p
            className={cn(
              "font-display text-2xl leading-none font-semibold tabular-nums narrow:text-3xl sm:text-4xl",
              recordClass,
            )}
          >
            {hasRecord ? formatRecord({ wins: winsForA, losses: winsForB, ties }) : "—"}
          </p>
          <button
            type="button"
            onClick={onSwap}
            disabled={!managerAId || !managerBId}
            aria-label="Swap managers"
            className={cn(
              "flex size-9 items-center justify-center rounded-lg text-(--text-secondary)",
              "transition hover:bg-(--surface-elevated) hover:text-(--accent)",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)",
              "disabled:cursor-not-allowed disabled:opacity-40",
            )}
          >
            <ArrowLeftRight aria-hidden className="size-4" />
          </button>
          {rivalry ? (
            <div className="max-narrow:hidden">
              <RivalryChip rivalry={rivalry} />
            </div>
          ) : null}
        </div>
        <ManagerPicker
          id="manager-b"
          label="Manager B"
          align="right"
          className="min-w-0"
          stackWhenTight
          manager={managerB}
          value={managerBId}
          options={options.filter((option) => option.value !== managerAId)}
          onChange={onChangeB}
        />
      </div>
      {rivalry ? (
        <div className="flex justify-center narrow:hidden">
          <RivalryChip rivalry={rivalry} />
        </div>
      ) : null}
      {hasRecord ? (
        <div
          className="h-1.5 overflow-hidden rounded-full bg-(--surface-elevated)"
          aria-hidden
        >
          <div
            className="h-full rounded-full bg-(--accent)"
            style={{ width: `${share}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

function RivalryChip({ rivalry }: { rivalry: RivalryScoreDto }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        rivalry.qualifies
          ? "border-(--accent) text-(--accent)"
          : "border-(--border) text-(--text-secondary)",
      )}
    >
      {rivalry.label}
    </span>
  );
}
