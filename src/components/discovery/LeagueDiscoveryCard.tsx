import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { formatLeagueStatus } from "../../../shared/sleeper/display";
import { countLabel } from "../../lib/format/count";
import { leagueTypeTone } from "../../lib/format/leagueType";
import { formatLeagueAge } from "../../lib/format/seasons";
import { Badge, type BadgeTone } from "../ui/Badge";
import { Card } from "../ui/Card";
import { interactiveCardClassName } from "../ui/interactiveCard";

type LeagueDiscoveryCardProps = {
  league: DiscoveryLeagueCard;
};

function statusTone(status: string | null): BadgeTone {
  if (status === "in_season") return "success";
  if (status === "drafting" || status === "pre_draft") return "accent";
  return "neutral";
}

export function LeagueDiscoveryCard({ league }: LeagueDiscoveryCardProps) {
  const title = league.name ?? "Unnamed league";
  const status = formatLeagueStatus(league.status);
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
            {league.leagueAgeYears != null ? (
              <p
                className="truncate text-xs text-(--text-secondary)"
                title="How many seasons this league has run"
              >
                {formatLeagueAge(league.leagueAgeYears)}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {status ? <Badge tone={statusTone(league.status)}>{status}</Badge> : null}
            {league.fromAdjacentSeason ? <Badge tone="warning">Prior season</Badge> : null}
            {league.leagueType ? (
              <Badge tone={leagueTypeTone(league.leagueType)}>{league.leagueType}</Badge>
            ) : null}
            {league.receptionScoring ? (
              <Badge tone={league.receptionScoring === "Standard" ? "neutral" : "info"}>
                {league.receptionScoring}
              </Badge>
            ) : null}
            {league.isSuperflex ? <Badge tone="warning">SF</Badge> : null}
            {league.isTePremium ? <Badge tone="success">TEP</Badge> : null}
            {league.totalRosters != null ? (
              <Badge>{countLabel(league.totalRosters, "team")}</Badge>
            ) : null}
            {detailsMissing ? <Badge>Season details unavailable</Badge> : null}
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
