import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { formatLeagueStatus } from "../../../shared/sleeper/display";
import { countLabel } from "../../lib/format/count";
import { formatLeagueAge } from "../../lib/format/seasons";
import { Card } from "../ui/Card";
import { interactiveCardClassName } from "../ui/interactiveCard";

type LeagueDiscoveryCardProps = {
  league: DiscoveryLeagueCard;
};

function statusDotClass(status: string | null): string {
  if (status === "in_season") return "bg-(--success)";
  if (status === "drafting" || status === "pre_draft") return "bg-(--accent)";
  return "bg-(--text-secondary)";
}

function statusTextClass(status: string | null): string {
  if (status === "in_season") return "text-(--success)";
  if (status === "drafting" || status === "pre_draft") return "text-(--accent)";
  return "text-(--text-secondary)";
}

function leagueMetaLine(league: DiscoveryLeagueCard): string | null {
  const parts: string[] = [];
  if (league.leagueAgeYears != null) {
    parts.push(formatLeagueAge(league.leagueAgeYears));
  }
  if (league.totalRosters != null) {
    parts.push(countLabel(league.totalRosters, "team"));
  }
  if (league.receptionScoring && league.receptionScoring !== "Standard") {
    parts.push(
      league.isTePremium === true
        ? `${league.receptionScoring} · TEP`
        : league.receptionScoring,
    );
  } else if (league.isTePremium === true) {
    parts.push("TEP");
  }
  return parts.length > 0 ? parts.join(" • ") : null;
}

export function LeagueDiscoveryCard({ league }: LeagueDiscoveryCardProps) {
  const title = league.name ?? "Unnamed league";
  const status = formatLeagueStatus(league.status);
  const meta = leagueMetaLine(league);
  const detailsMissing = !league.leagueType && league.totalRosters == null;

  return (
    <Card as="article" padded={false} className={interactiveCardClassName}>
      <div className="flex items-center gap-3">
        {league.avatarUrl ? (
          <img
            src={league.avatarUrl}
            alt=""
            className="size-12 shrink-0 rounded-md object-cover ring-1 ring-(--border) transition group-hover:ring-(--accent) sm:size-14"
            width={56}
            height={56}
          />
        ) : (
          <div
            className="font-display flex size-12 shrink-0 items-center justify-center rounded-md bg-(--accent-soft) text-sm font-semibold text-(--accent) ring-1 ring-(--border) transition group-hover:ring-(--accent) sm:size-14 sm:text-base"
            aria-hidden
          >
            {(title.slice(0, 2) || "LG").toUpperCase()}
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="min-w-0">
            <h3 className="font-display truncate text-base font-semibold text-(--text-primary) sm:text-lg">
              {title}
            </h3>
            {meta ? (
              <p className="truncate text-xs text-(--text-secondary)">{meta}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {league.leagueType ? (
              <span className="rounded-md border border-(--accent)/50 px-2 py-0.5 text-xs font-medium text-(--accent)">
                {league.leagueType}
              </span>
            ) : null}
            {league.fromAdjacentSeason ? (
              <span className="rounded-md border border-(--warning)/40 px-2 py-0.5 text-xs font-medium text-(--warning)">
                Prior season
              </span>
            ) : null}
            {status ? (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusTextClass(league.status)}`}
              >
                <span
                  className={`size-1.5 shrink-0 rounded-full ${statusDotClass(league.status)}`}
                  aria-hidden
                />
                {status}
              </span>
            ) : null}
            {detailsMissing ? (
              <span className="text-xs text-(--text-secondary)">
                Season details unavailable
              </span>
            ) : null}
          </div>
        </div>

        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-(--text-secondary) transition group-hover:bg-(--accent-soft) group-hover:text-(--accent) sm:size-9"
          aria-hidden
        >
          <ChevronRight className="size-5" />
        </span>
      </div>

      <Link
        to={`/leagues/${league.leagueSeasonId}`}
        className="absolute inset-0 rounded-lg"
        aria-label="Open league"
      />
    </Card>
  );
}
