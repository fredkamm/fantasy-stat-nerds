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
  const share = hasRecord && decided > 0 ? (winsForA / decided) * 100 : 0;

  return (
    <div className="pt-1 pb-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 min-[900px]:gap-4">
        <ManagerPicker
          id="manager-a"
          label="Manager A"
          align="left"
          className="min-w-0"
          layout="stack"
          manager={managerA}
          value={managerAId}
          options={options.filter((option) => option.value !== managerBId)}
          onChange={onChangeA}
        />
        <div className="min-w-[7.2rem] px-1.5 text-center">
          <p className="font-display text-[44px] leading-none font-bold tracking-[-0.04em] text-(--text-primary) tabular-nums min-[900px]:text-[56px]">
            {hasRecord ? formatRecord({ wins: winsForA, losses: winsForB, ties }) : "—"}
          </p>
          <button
            type="button"
            onClick={onSwap}
            disabled={!managerAId || !managerBId}
            aria-label="Swap managers"
            className={cn(
              "mt-2 text-xs font-semibold text-[#76879b]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)",
              "disabled:cursor-not-allowed disabled:opacity-40",
            )}
          >
            Swap
          </button>
          {rivalry ? (
            <p className="mt-1.25 text-xs font-semibold text-(--accent)">
              {rivalry.label}
            </p>
          ) : null}
        </div>
        <ManagerPicker
          id="manager-b"
          label="Manager B"
          align="right"
          className="min-w-0"
          layout="stack"
          manager={managerB}
          value={managerBId}
          options={options.filter((option) => option.value !== managerAId)}
          onChange={onChangeB}
        />
      </div>
      {hasRecord ? (
        <div
          className="mt-4 flex h-1.25 overflow-hidden rounded-[3px] bg-[#1a2430] min-[900px]:mt-4.5 min-[900px]:h-1.5"
          aria-hidden
        >
          {decided > 0 ? (
            <div
              className="h-full rounded-[3px_0_0_3px] bg-(--accent)"
              style={{ width: `${share}%` }}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
