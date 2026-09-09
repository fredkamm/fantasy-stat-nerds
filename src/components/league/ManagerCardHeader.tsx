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
  const hasAwards = Boolean(awards && awards.length > 0);

  return (
    <div className={cn("grid items-center gap-x-3 gap-y-1", headerGrid(hasAwards))}>
      <div className="[grid-area:identity] flex min-w-0 items-center gap-3">
        <div className="relative shrink-0">
          <ManagerAvatar
            url={avatarUrl}
            displayName={displayName}
            username={username}
            size="sm"
            className="transition group-hover:ring-(--accent)"
          />
          {rank != null ? (
            <span
              className={cn(
                "font-display absolute -top-1 -left-1 flex size-5 items-center justify-center rounded-full",
                "border border-(--border) text-[10px] font-semibold tabular-nums leading-none",
                "ring-2 ring-(--surface)",
                rank === 1
                  ? "bg-(--warning) text-(--accent-contrast)"
                  : "bg-(--surface-elevated) text-(--text-primary)",
              )}
              aria-label={`Rank ${rank}`}
            >
              {rank}
            </span>
          ) : null}
        </div>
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
          className="[grid-area:awards] relative z-10 min-w-0 w-full"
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

function headerGrid(hasAwards: boolean): string {
  if (hasAwards) {
    return "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'identity_chevron'_'awards_awards']";
  }
  return "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'identity_chevron']";
}
