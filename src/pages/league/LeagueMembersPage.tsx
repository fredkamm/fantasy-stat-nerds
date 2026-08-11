import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { LeagueMembershipResolutionDto } from "../../../shared/api/membership";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { DiscoveryApiError } from "../../lib/api/discovery";
import { fetchLeagueHistory } from "../../lib/api/history";

export function LeagueMembersPage() {
  const { leagueId = "" } = useParams();
  const [membership, setMembership] = useState<LeagueMembershipResolutionDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const history = await fetchLeagueHistory(leagueId, {
          groups: ["leagueIdentityData", "leagueMemberData", "settingsHistoryData"],
        });
        if (!cancelled) setMembership(history.membership);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof DiscoveryApiError ? err.message : "Could not resolve members.");
        setMembership(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (!leagueId) return;
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, reloadKey]);

  if (loading) {
    return <LoadingState label="Resolving managers and franchises" />;
  }

  if (error) {
    return (
      <ErrorState
        title="Membership resolution failed"
        message={error}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );
  }

  if (!membership) {
    return (
      <EmptyState
        title="Membership unavailable"
        description="League member data could not be assembled for this history request."
      />
    );
  }

  const current = membership.managers.filter((m) => m.membershipStatus === "current");
  const former = membership.managers.filter((m) => m.membershipStatus === "former");

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Members"
        description="Managers resolved by Sleeper user_id. Franchises are separate continuing roster slots."
      />

      {membership.warnings.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-(--warning)">
          {membership.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      <section className="space-y-3">
        <h3 className="font-semibold text-(--text-primary)">
          Current members ({current.length})
        </h3>
        {current.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">No current primary/co-owners resolved.</p>
        ) : (
          <ul className="space-y-3">
            {current.map((manager) => (
              <ManagerRow key={manager.managerId} manager={manager} />
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-(--text-primary)">
          Former members ({former.length})
        </h3>
        {former.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">No alumni in the assembled history.</p>
        ) : (
          <ul className="space-y-3">
            {former.map((manager) => (
              <ManagerRow key={manager.managerId} manager={manager} />
            ))}
          </ul>
        )}
      </section>

      {membership.vacantRosters.length > 0 ? (
        <EmptyState
          title={`${membership.vacantRosters.length} vacant roster(s)`}
          description="These roster slots have no resolvable owner_id. Franchise history is preserved without inventing a person."
        />
      ) : null}

      <section className="space-y-3">
        <h3 className="font-semibold text-(--text-primary)">
          Franchises ({membership.franchises.length})
        </h3>
        <ul className="space-y-3">
          {membership.franchises.map((franchise) => (
            <li
              key={franchise.franchiseId}
              className="rounded-md border border-(--border) bg-(--surface) p-4 text-sm"
            >
              <div className="flex flex-wrap gap-2">
                <Badge>Slot {franchise.rosterSlotId}</Badge>
                <Badge tone="accent">{franchise.confidence} confidence</Badge>
                <Badge>{franchise.continuityMethod}</Badge>
              </div>
              <p className="mt-2 text-(--text-secondary)">
                Seasons:{" "}
                {franchise.seasons
                  .map((link) => `${link.season}→${link.managerId ?? "vacant"}`)
                  .join(", ")}
              </p>
              {franchise.ownerChanges.length > 0 ? (
                <p className="mt-1 text-(--text-secondary)">
                  Owner changes:{" "}
                  {franchise.ownerChanges
                    .map(
                      (change) =>
                        `${change.fromSeason}/${change.fromManagerId ?? "vacant"} → ${change.toSeason}/${change.toManagerId ?? "vacant"}`,
                    )
                    .join("; ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ManagerRow({
  manager,
}: {
  manager: LeagueMembershipResolutionDto["managers"][number];
}) {
  return (
    <li className="rounded-md border border-(--border) bg-(--surface) p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium text-(--text-primary)">
            {manager.currentDisplayName ?? manager.currentUsername ?? manager.managerId}
          </p>
          <p className="text-sm text-(--text-secondary)">
            {manager.currentUsername ? `@${manager.currentUsername}` : "username unavailable"} ·{" "}
            {manager.managerId}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          <Badge tone={manager.membershipStatus === "current" ? "success" : "neutral"}>
            {manager.membershipStatus}
          </Badge>
          {manager.coOwnerSeasons.length > 0 ? <Badge>Co-owner seasons</Badge> : null}
        </div>
      </div>
      <p className="mt-2 text-sm text-(--text-secondary)">
        Primary seasons: {manager.primarySeasons.join(", ") || "none"}
        {manager.coOwnerSeasons.length > 0
          ? ` · Co-owner: ${manager.coOwnerSeasons.join(", ")}`
          : ""}
      </p>
    </li>
  );
}
