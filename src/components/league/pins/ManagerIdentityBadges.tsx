import type { ReactNode } from "react";
import { cn } from "../../../lib/cn";
import { formatLeagueAge, formatSeasonSpan } from "../../../lib/format/seasons";
import { pinIconClass, pinLabelClass, PinWell, type PinSize } from "./PinWell";

export function ManagerIdentityBadges({
  seasons,
  coOwnerSeasons = [],
  size = "lg",
  className,
}: {
  seasons: string[];
  coOwnerSeasons?: string[];
  size?: PinSize;
  className?: string;
}) {
  const seasonCount = seasons.length;
  const seasonSpan = seasonCount > 0 ? formatSeasonSpan(seasons) : "";
  const seasonAge = seasonCount > 0 ? formatLeagueAge(seasonCount) : "";
  const seasonTitle = [seasonAge, seasonSpan].filter(Boolean).join(" · ");
  const coOwnerSpan =
    coOwnerSeasons.length > 0 ? formatSeasonSpan(coOwnerSeasons) : "";

  if (seasonCount === 0 && !coOwnerSpan) return null;

  return (
    <ul
      className={cn("flex list-none flex-wrap items-center gap-x-3 gap-y-1.5", className)}
      aria-label="League membership"
    >
      {seasonCount > 0 ? (
        <li>
          <IdentityCluster
            label={seasonCount === 1 ? "Season" : "Seasons"}
            detail={seasonSpan || null}
            title={seasonTitle}
            tone="tenure"
            size={size}
          >
            <span
              aria-hidden
              className={cn(
                "font-stat font-semibold tabular-nums leading-none",
                seasonCount > 9 ? "text-xs" : "text-sm",
              )}
            >
              {seasonCount}
            </span>
          </IdentityCluster>
        </li>
      ) : null}
      {coOwnerSpan ? (
        <li>
          <IdentityCluster
            label="Co-owner"
            detail={coOwnerSpan}
            title={`Co-owner · ${coOwnerSpan}`}
            tone="coOwner"
            size={size}
          >
            <CoOwnerMark className={pinIconClass[size]} />
          </IdentityCluster>
        </li>
      ) : null}
    </ul>
  );
}

function IdentityCluster({
  label,
  detail,
  title,
  tone,
  size,
  children,
}: {
  label: string;
  detail?: string | null;
  title: string;
  tone: "tenure" | "coOwner";
  size: PinSize;
  children: ReactNode;
}) {
  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={title}
      aria-label={title}
    >
      <PinWell tone={tone} size={size}>
        {children}
      </PinWell>
      <span className="min-w-0">
        <span
          aria-hidden
          className={cn(
            "block text-xs font-medium leading-none whitespace-nowrap",
            pinLabelClass[tone],
          )}
        >
          {label}
        </span>
        {detail ? (
          <span
            aria-hidden
            className="mt-0.5 block truncate text-[11px] leading-none text-(--text-secondary)"
          >
            {detail}
          </span>
        ) : null}
      </span>
    </span>
  );
}

function CoOwnerMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <circle cx="9" cy="8.2" r="2.7" />
      <path d="M3.7 18.7c.35-2.7 2.35-4.15 5.3-4.15 2.95 0 4.95 1.45 5.3 4.15a.7.7 0 0 1-.7.8H4.4a.7.7 0 0 1-.7-.8Z" />
      <circle cx="16.1" cy="8.4" r="2.35" />
      <path d="M12.35 18.7c.45-2.05 1.85-3.25 4.05-3.25 2.2 0 3.6 1.2 4.05 3.25a.65.65 0 0 1-.64.8h-6.82a.65.65 0 0 1-.64-.8Z" />
    </svg>
  );
}
