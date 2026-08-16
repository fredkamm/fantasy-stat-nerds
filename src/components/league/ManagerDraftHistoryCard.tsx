import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { DraftedPlayerStatDto, ManagerDraftHistoryDto } from "../../../shared/api/draft";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { cn } from "../../lib/cn";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { playerDisplayName } from "../../lib/format/playerName";
import { formatSeasonSpan } from "../../lib/format/seasons";
import { Card } from "../ui/Card";
import { ManagerAvatar } from "./ManagerAvatar";

export function ManagerDraftHistoryCard({
  leagueId,
  row,
  card,
}: {
  leagueId: string;
  row: ManagerDraftHistoryDto;
  card: DirectoryManagerCard | undefined;
}) {
  const title = managerTitle(row.manager);
  const subtitle = managerSubtitle({
    ...row.manager,
    teamName: card?.teamName ?? row.manager.teamName,
  });
  const managerId = row.manager.managerId;
  const top = row.mostFrequentlyDraftedPlayers[0];
  const next = row.mostFrequentlyDraftedPlayers[1];

  return (
    <Card
      as="article"
      padded={false}
      className="group relative p-2.5 transition hover:border-(--accent) hover:shadow-glow focus-within:border-(--accent) sm:p-3"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 sm:grid-cols-[auto_minmax(10rem,1.2fr)_minmax(11rem,1fr)_minmax(11rem,1fr)_auto] sm:gap-x-4">
        <ManagerAvatar
          url={card?.avatarUrl}
          displayName={row.manager.displayName}
          username={row.manager.username}
          size="xs"
          className="transition group-hover:ring-(--accent)"
        />
        <div className="min-w-0">
          <h3 className="font-display truncate text-sm font-semibold text-(--text-primary)">
            {title}
          </h3>
          {subtitle ? (
            <p className="truncate text-xs text-(--text-secondary)">{subtitle}</p>
          ) : null}
        </div>
        <div className="col-span-3 grid grid-cols-2 gap-4 sm:contents">
          <DraftedStat label="Most drafted" player={top} />
          <DraftedStat label="Also" player={next} />
        </div>
        {managerId ? (
          <span
            className="col-start-3 row-start-1 flex size-7 shrink-0 items-center justify-center rounded-md text-(--text-secondary) transition group-hover:bg-(--accent-soft) group-hover:text-(--accent) sm:col-start-5 sm:size-8"
            aria-hidden
          >
            <ChevronRight className="size-4" />
          </span>
        ) : null}
      </div>

      {managerId ? (
        <Link
          to={`/leagues/${leagueId}/managers/${managerId}`}
          className={cn("absolute inset-0 rounded-lg")}
          aria-label={`Open ${title} profile`}
        />
      ) : null}
    </Card>
  );
}

function DraftedStat({
  label,
  player,
}: {
  label: string;
  player: DraftedPlayerStatDto | undefined;
}) {
  const meta = player
    ? [player.position, player.seasons.length > 0 ? formatSeasonSpan(player.seasons) : null]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <div className="min-w-0">
      <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        {label}
      </p>
      {player ? (
        <p className="font-display truncate text-sm font-semibold text-(--text-primary)">
          {playerDisplayName(player.fullName, player.playerId)}
          <span className="font-stat text-xs font-semibold text-(--text-secondary)">
            {" "}
            ({player.timesDrafted})
          </span>
        </p>
      ) : (
        <p className="font-display text-sm font-semibold text-(--text-secondary)">—</p>
      )}
      <p className="truncate text-xs text-(--text-secondary)">{meta || "\u00a0"}</p>
    </div>
  );
}
