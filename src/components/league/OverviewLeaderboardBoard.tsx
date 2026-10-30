import { useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "../../lib/cn";
import { managerLabel } from "../../lib/format/managerLabel";
import { Card } from "../ui/Card";
import { LeaderboardEmpty } from "./LeaderboardEmpty";
import { LeaderboardRow } from "./LeaderboardRow";

type OverviewBoardRow = {
  managerId: string;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
  value: number;
  display?: string;
  detail?: string;
};

export type OverviewBoardSpec = {
  id: string;
  title: string;
  scopeLabel?: string;
  empty: string;
  rows: OverviewBoardRow[];
  valueClass: string;
  valueNoun?: string;
  valueNounPlural?: string;
};

type OverviewLeaderboardBoardProps = {
  boards: OverviewBoardSpec[];
  openId: string | null;
  onToggle: (id: string) => void;
  leagueId: string;
};

export function OverviewLeaderboardBoard({
  boards,
  openId,
  onToggle,
  leagueId,
}: OverviewLeaderboardBoardProps) {
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const previousOpenId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const previous = previousOpenId.current;
    previousOpenId.current = openId;

    // Skip the initial mount so the page doesn't jump on first paint.
    if (previous === undefined) return;
    if (!openId || openId === previous) return;

    const frame = requestAnimationFrame(() => {
      const card = cardRefs.current.get(openId);
      if (!card) return;
      scrollOpenBoardWithTrailing(card);
    });

    return () => cancelAnimationFrame(frame);
  }, [openId]);

  return (
    <div className="flex flex-col gap-2.5">
      {boards.map((board) => {
        const open = openId === board.id;
        const leader = board.rows[0];
        const preview = leader
          ? `${managerLabel(leader)} · ${leader.display ?? String(leader.value)}`
          : board.empty;

        return (
          <div
            key={board.id}
            ref={(node) => {
              if (node) cardRefs.current.set(board.id, node);
              else cardRefs.current.delete(board.id);
            }}
          >
            <Card padded={false} className="overflow-hidden">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`overview-board-${board.id}`}
                id={`overview-board-trigger-${board.id}`}
                className={cn(
                  "min-h-touch flex w-full items-center gap-3 px-3 text-left sm:px-4",
                  open && "border-b border-(--border)",
                )}
                onClick={() => onToggle(board.id)}
              >
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-(--text-primary)">
                  {board.title}
                </span>
                <span className="max-w-[55%] truncate text-sm text-(--text-secondary)">
                  {open ? (board.scopeLabel ?? "All-time") : preview}
                </span>
                <ChevronRight
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0 text-(--text-secondary) transition-transform",
                    open && "rotate-90",
                  )}
                />
              </button>

              {open ? (
                <div
                  id={`overview-board-${board.id}`}
                  role="region"
                  aria-labelledby={`overview-board-trigger-${board.id}`}
                >
                  {board.rows.length === 0 ? (
                    <div className="p-4">
                      <LeaderboardEmpty title={board.empty} />
                    </div>
                  ) : (
                    <ol className="divide-y divide-(--border) px-3 sm:px-4">
                      {board.rows.map((row, index) => (
                        <LeaderboardRow
                          key={`${row.managerId}-${index}-${row.detail ?? ""}`}
                          rank={index + 1}
                          leagueId={leagueId}
                          managerId={row.managerId}
                          displayName={row.displayName}
                          username={row.username}
                          avatarUrl={row.avatarUrl}
                          value={row.value}
                          display={row.display}
                          valueClass={board.valueClass}
                          valueLabel={nounFor(
                            row.value,
                            board.valueNoun,
                            board.valueNounPlural,
                          )}
                          detail={row.detail}
                          dense
                        />
                      ))}
                    </ol>
                  )}
                </div>
              ) : null}
            </Card>
          </div>
        );
      })}
    </div>
  );
}

function scrollOpenBoardWithTrailing(openCard: HTMLElement) {
  const openRect = openCard.getBoundingClientRect();
  const next = openCard.nextElementSibling;
  // Keep the open board and the next collapsed section below it in view together.
  const regionTop = openRect.top;
  const regionBottom = next ? next.getBoundingClientRect().bottom : openRect.bottom;
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const pad = 12;

  if (regionTop >= pad && regionBottom <= viewportHeight - pad) return;

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
  const regionHeight = regionBottom - regionTop;

  if (regionHeight <= viewportHeight - pad * 2) {
    // Open card + next board fit — scroll the least amount to reveal them.
    if (regionBottom > viewportHeight - pad) {
      window.scrollBy({ top: regionBottom - (viewportHeight - pad), behavior });
    } else if (regionTop < pad) {
      window.scrollBy({ top: regionTop - pad, behavior });
    }
    return;
  }

  // Region taller than the viewport — pin the open card to the top.
  openCard.scrollIntoView({ block: "start", behavior });
}

function nounFor(value: number, noun?: string, plural?: string): string | undefined {
  if (!noun) return undefined;
  return value === 1 ? noun : (plural ?? `${noun}s`);
}
