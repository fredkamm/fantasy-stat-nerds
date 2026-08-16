import type { H2hManagerOption, RivalryScoreDto } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { initials } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";

export type H2hVersusSide = H2hManagerOption & {
  avatarUrl?: string | null;
  teamName?: string | null;
};

export function H2hVersusHero({
  managerA,
  managerB,
  winsForA,
  winsForB,
  ties,
  rivalry,
}: {
  managerA: H2hVersusSide;
  managerB: H2hVersusSide;
  winsForA: number;
  winsForB: number;
  ties: number;
  rivalry: RivalryScoreDto;
}) {
  const decided = winsForA + winsForB;
  const share = decided > 0 ? Math.round((winsForA / decided) * 100) : 50;
  const recordClass =
    winsForA > winsForB
      ? "text-(--success)"
      : winsForA < winsForB
        ? "text-(--danger)"
        : "text-(--text-primary)";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <VersusManager manager={managerA} align="left" />
        <div className="shrink-0 text-center">
          <p
            className={cn(
              "font-display text-3xl font-semibold tabular-nums leading-none sm:text-4xl",
              recordClass,
            )}
          >
            {formatRecord({ wins: winsForA, losses: winsForB, ties })}
          </p>
          <p className="mt-1.5">
            <Badge tone={rivalry.qualifies ? "accent" : "neutral"}>{rivalry.label}</Badge>
          </p>
        </div>
        <VersusManager manager={managerB} align="right" />
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-(--surface-elevated)" aria-hidden>
        <div className="h-full rounded-full bg-(--accent)" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

function VersusManager({
  manager,
  align,
}: {
  manager: H2hVersusSide;
  align: "left" | "right";
}) {
  const title = managerTitle(manager);
  const subtitle = managerSubtitle(manager);

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3",
        align === "right" && "flex-row-reverse text-right",
      )}
    >
      {manager.avatarUrl ? (
        <img
          src={manager.avatarUrl}
          alt=""
          className="size-12 shrink-0 rounded-full object-cover ring-1 ring-(--border) sm:size-16"
          width={64}
          height={64}
        />
      ) : (
        <div
          className="font-display flex size-12 shrink-0 items-center justify-center rounded-full bg-(--accent-soft) text-sm font-semibold text-(--accent) ring-1 ring-(--border) sm:size-16 sm:text-lg"
          aria-hidden
        >
          {initials(manager.displayName, manager.username)}
        </div>
      )}
      <div className="min-w-0">
        <p className="font-display truncate text-base font-semibold text-(--text-primary) sm:text-lg">
          {title}
        </p>
        {subtitle ? (
          <p className="truncate text-xs text-(--text-secondary) sm:text-sm">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}
