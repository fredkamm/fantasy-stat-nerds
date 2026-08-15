import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ManagerName } from "./ManagerName";

export function OverviewRivalries({
  overview,
  leagueId,
}: {
  overview: LeagueOverviewResponse;
  leagueId: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link
          to={`/leagues/${leagueId}/h2h`}
          className="min-h-touch inline-flex items-center gap-1 text-sm font-semibold"
        >
          Full H2H
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      </div>
      {overview.topRivalries.length === 0 ? (
        <EmptyState
          title="No rivalries yet"
          description="Need a few games between the same two managers first."
        />
      ) : (
        <ul className="space-y-3">
          {overview.topRivalries.map((rivalry) => (
            <li key={`${rivalry.managerAId}-${rivalry.managerBId}`}>
              <Card className="transition hover:border-(--accent) hover:shadow-glow sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-lg font-semibold text-(--text-primary)">
                      <ManagerName
                        leagueId={leagueId}
                        managerId={rivalry.managerAId}
                        displayName={rivalry.displayNameA}
                      />{" "}
                      <span className="text-(--text-secondary)">vs</span>{" "}
                      <ManagerName
                        leagueId={leagueId}
                        managerId={rivalry.managerBId}
                        displayName={rivalry.displayNameB}
                      />
                    </p>
                    <p className="text-sm text-(--text-secondary)">
                      {rivalry.games} games · {rivalry.winsForA}-{rivalry.winsForB}
                      {rivalry.ties > 0 ? `-${rivalry.ties}` : ""}
                    </p>
                  </div>
                  <Badge tone="accent">{rivalry.games} meetings</Badge>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
