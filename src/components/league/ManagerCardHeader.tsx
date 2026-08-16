import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { ManagerAvatar } from "./ManagerAvatar";

export const managerCardClassName =
  "group relative p-3 transition hover:border-(--accent) hover:shadow-glow focus-within:border-(--accent) sm:p-4";

export function ManagerCardHeader({
  rank,
  avatarUrl,
  displayName,
  username,
  title,
  subtitle,
  trailing,
  heading = true,
}: {
  rank?: number;
  avatarUrl: string | null | undefined;
  displayName: string | null;
  username: string | null;
  title: string;
  subtitle?: string | null;
  trailing?: ReactNode;
  heading?: boolean;
}) {
  const TitleTag = heading ? "h3" : "p";
  return (
    <div className="flex items-center gap-3">
      {rank != null ? (
        <span
          className={cn(
            "font-display flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold tabular-nums sm:size-9",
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
      <ManagerAvatar
        url={avatarUrl}
        displayName={displayName}
        username={username}
        size="sm"
        className="transition group-hover:ring-(--accent)"
      />
      <div className="min-w-0 flex-1">
        <TitleTag className="font-display truncate text-base font-semibold text-(--text-primary)">
          {title}
        </TitleTag>
        {subtitle ? (
          <p className="truncate text-xs text-(--text-secondary)">{subtitle}</p>
        ) : null}
      </div>
      {trailing === undefined ? (
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-(--text-secondary) transition group-hover:bg-(--accent-soft) group-hover:text-(--accent) sm:size-9"
          aria-hidden
        >
          <ChevronRight className="size-5" />
        </span>
      ) : (
        trailing
      )}
    </div>
  );
}
