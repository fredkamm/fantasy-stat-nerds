import type { ReactNode } from "react";
import { Link } from "react-router";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { formatLeagueStatus } from "../../../shared/sleeper/display";
import { formatLeagueAge, formatSeasonTenure } from "../../lib/format/seasons";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

type LeagueDiscoveryCardProps = {
  league: DiscoveryLeagueCard;
};

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "info";

function statusTone(status: string | null): BadgeTone {
  if (status === "in_season") return "success";
  if (status === "drafting" || status === "pre_draft") return "accent";
  return "neutral";
}

function leagueTypeTone(
  leagueType: NonNullable<DiscoveryLeagueCard["leagueType"]>,
): BadgeTone {
  if (leagueType === "Dynasty") return "accent";
  if (leagueType === "Keeper") return "warning";
  return "info";
}

function MetaChip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md bg-(--surface-elevated) px-2 py-1 text-xs text-(--text-secondary)">
      {children}
    </span>
  );
}

export function LeagueDiscoveryCard({ league }: LeagueDiscoveryCardProps) {
  const title = league.name ?? "Unnamed league";
  const status = formatLeagueStatus(league.status);

  return (
    <Card
      as="article"
      className="group relative transition focus-within:border-(--accent) hover:border-(--accent) hover:shadow-glow sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-5">
        <div className="flex min-w-0 items-start gap-4">
          {league.avatarUrl ? (
            <img
              src={league.avatarUrl}
              alt=""
              className="size-14 shrink-0 rounded-md object-cover ring-1 ring-(--border) transition group-hover:ring-(--accent)"
              width={56}
              height={56}
            />
          ) : (
            <div
              className="font-display flex size-14 shrink-0 items-center justify-center rounded-md bg-(--accent-soft) text-base font-semibold text-(--accent) ring-1 ring-(--border) transition group-hover:ring-(--accent)"
              aria-hidden
            >
              {(title.slice(0, 2) || "LG").toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h3 className="font-display min-w-0 truncate text-lg font-semibold text-(--text-primary)">
                {title}
              </h3>
              {league.leagueAgeYears != null ? (
                <span
                  className="shrink-0 font-mono text-xs tracking-wide text-(--text-secondary)"
                  title="How many seasons this league has run"
                >
                  {formatLeagueAge(league.leagueAgeYears)}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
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
                <MetaChip>
                  <span className="font-mono">{league.totalRosters}</span> teams
                </MetaChip>
              ) : null}
              {league.seasonsParticipated != null ? (
                <MetaChip>
                  <span className="font-mono">
                    {formatSeasonTenure(league.seasonsParticipated)}
                  </span>
                </MetaChip>
              ) : null}
              {!league.leagueType &&
              league.totalRosters == null &&
              league.seasonsParticipated == null ? (
                <MetaChip>Season details unavailable</MetaChip>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {status ? <Badge tone={statusTone(league.status)}>{status}</Badge> : null}
          {league.fromAdjacentSeason ? <Badge tone="warning">Prior season</Badge> : null}
          <Link
            to={`/leagues/${league.leagueSeasonId}`}
            className="min-h-touch inline-flex items-center gap-1.5 rounded-md px-2 text-sm font-semibold after:absolute after:inset-0 after:rounded-lg"
          >
            Open league
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-0.5"
            >
              &rarr;
            </span>
          </Link>
        </div>
      </div>
    </Card>
  );
}
