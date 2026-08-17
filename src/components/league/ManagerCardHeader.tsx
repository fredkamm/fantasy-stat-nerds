import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import type { ManagerAward } from "../../../shared/api/managerAwards";
import { cn } from "../../lib/cn";
import { formatManagerTenure } from "../../lib/format/seasons";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerAwardBadges } from "./awards/ManagerAwardBadges";
import { MembershipStatusIcon } from "./MembershipStatusIcon";

export function ManagerCardHeader({
  rank,
  avatarUrl,
  displayName,
  username,
  title,
  subtitle,
  trailing,
  heading = true,
  awards,
  membershipStatus,
  seasons,
  coOwnerSeasons,
}: {
  rank?: number;
  avatarUrl: string | null | undefined;
  displayName: string | null;
  username: string | null;
  title: string;
  subtitle?: string | null;
  trailing?: ReactNode;
  heading?: boolean;
  awards?: ManagerAward[];
  membershipStatus?: "current" | "former" | "unresolved";
  seasons?: string[];
  coOwnerSeasons?: string[];
}) {
  const TitleTag = heading ? "h3" : "p";
  const tenure = formatManagerTenure(seasons, coOwnerSeasons);
  const hasRank = rank != null;
  const hasAwards = Boolean(awards && awards.length > 0);

  return (
    <div className={cn("grid items-center gap-x-3 gap-y-1.5", headerGrid(hasRank, hasAwards))}>
      {hasRank ? (
        <span
          className={cn(
            "[grid-area:rank] font-display flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold tabular-nums narrow:size-8 narrow:text-sm sm:size-9",
            rank === 1
              ? "bg-(--warning-soft) text-(--warning)"
              : rank === 2
                ? "bg-(--surface-elevated) text-(--text-primary)"
                : "text-(--text-secondary)",
          )}
          aria-label={`Rank ${rank}`}
        >
          {rank}
        </span>
      ) : null}

      <div className="[grid-area:identity] flex min-w-0 items-center gap-3">
        <ManagerAvatar
          url={avatarUrl}
          displayName={displayName}
          username={username}
          size="sm"
          className="transition group-hover:ring-(--accent)"
        />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <TitleTag className="font-display min-w-0 truncate text-base font-semibold text-(--text-primary)">
              {title}
            </TitleTag>
            {membershipStatus ? (
              <MembershipStatusIcon status={membershipStatus} />
            ) : null}
          </div>
          {subtitle ? (
            <p className="truncate text-xs text-(--text-secondary)">{subtitle}</p>
          ) : null}
          {tenure ? (
            <p className="truncate text-xs text-(--text-secondary)">{tenure}</p>
          ) : null}
        </div>
      </div>

      {hasAwards ? (
        <ManagerAwardBadges
          awards={awards ?? []}
          size="sm"
          className="[grid-area:awards] relative z-10 min-w-0 w-max max-w-full max-narrow:w-full"
        />
      ) : null}

      <HeaderTrailing trailing={trailing} />
    </div>
  );
}

function HeaderTrailing({ trailing }: { trailing?: ReactNode }) {
  if (trailing === null) return null;
  const className =
    "[grid-area:chevron] flex size-7 shrink-0 items-center justify-center rounded-md text-(--text-secondary) transition group-hover:bg-(--accent-soft) group-hover:text-(--accent) narrow:size-8 sm:size-9";
  if (trailing !== undefined) {
    return <div className="[grid-area:chevron] justify-self-end">{trailing}</div>;
  }
  return (
    <span className={className} aria-hidden>
      <ChevronRight className="size-5" />
    </span>
  );
}

function headerGrid(hasRank: boolean, hasAwards: boolean): string {
  if (hasRank && hasAwards) {
    return "grid-cols-[auto_minmax(0,1fr)_max-content_auto] [grid-template-areas:'rank_identity_awards_chevron'] max-narrow:grid-cols-[auto_minmax(0,1fr)_auto] max-narrow:[grid-template-areas:'rank_identity_chevron'_'awards_awards_awards']";
  }
  if (hasAwards) {
    return "grid-cols-[minmax(0,1fr)_max-content_auto] [grid-template-areas:'identity_awards_chevron'] max-narrow:grid-cols-[minmax(0,1fr)_auto] max-narrow:[grid-template-areas:'identity_chevron'_'awards_awards']";
  }
  if (hasRank) {
    return "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'rank_identity_chevron']";
  }
  return "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'identity_chevron']";
}
