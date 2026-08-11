import { useEffect, useState } from "react";
import { Link, Outlet, useParams } from "react-router";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { MainContainer } from "./MainContainer";
import { LeagueHeader } from "./LeagueHeader";
import { LeagueNav } from "./LeagueNav";
import { MobileLeagueNav } from "./MobileLeagueNav";
import { DiscoveryApiError, fetchLeagueSummary } from "../../lib/api/discovery";
import { fetchLeagueOverview } from "../../lib/api/overview";
import { LeagueSummaryProvider } from "../../lib/league/LeagueSummaryProvider";
import { LeagueOverviewProvider } from "../../lib/league/LeagueOverviewProvider";

export function LeagueShell() {
  const { leagueId = "" } = useParams();

  if (!leagueId) {
    return (
      <MainContainer className="space-y-4">
        <ErrorState title="Missing league" message="No league id was provided." />
        <Link to="/" className="min-h-touch inline-flex items-center font-medium">
          Back to username search
        </Link>
      </MainContainer>
    );
  }

  return <LeagueShellLoaded leagueId={leagueId} />;
}

function LeagueShellLoaded({ leagueId }: { leagueId: string }) {
  const [data, setData] = useState<LeagueSummaryResponse | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      // Warm overview in parallel with summary (shared in-flight dedupe).
      void fetchLeagueOverview(leagueId);
      try {
        const summary = await fetchLeagueSummary(leagueId);
        if (!cancelled) setData(summary);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DiscoveryApiError) {
          setError({
            title: err.code === "not_found" ? "League not found" : "League lookup failed",
            message:
              err.code === "unavailable"
                ? "Sleeper is temporarily unavailable."
                : err.message,
          });
        } else {
          setError({
            title: "League lookup failed",
            message: "Could not load this league from Sleeper.",
          });
        }
        setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, reloadKey]);

  if (loading) {
    return (
      <MainContainer>
        <LoadingState label="Loading league" />
      </MainContainer>
    );
  }

  if (error || !data) {
    return (
      <MainContainer className="space-y-4">
        <ErrorState
          title={error?.title ?? "League unavailable"}
          message={error?.message ?? "Unknown error"}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
        <Link to="/" className="min-h-touch inline-flex items-center font-medium">
          Back to username search
        </Link>
      </MainContainer>
    );
  }

  return (
    <LeagueSummaryProvider value={data}>
      <LeagueOverviewProvider leagueId={leagueId}>
        <MainContainer>
          <LeagueHeader
            name={data.league.name ?? "Unnamed league"}
            season={data.league.season ?? "—"}
            scoring={data.league.leagueType ?? "Format unknown"}
            founded={
              data.league.previousLeagueSeasonId
                ? "Linked prior season"
                : "Current season identity"
            }
          />
          <MobileLeagueNav leagueId={leagueId} />
          <LeagueNav leagueId={leagueId} />
          <Outlet />
        </MainContainer>
      </LeagueOverviewProvider>
    </LeagueSummaryProvider>
  );
}
