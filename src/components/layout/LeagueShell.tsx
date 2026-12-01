import { useEffect, useState } from "react";
import { Link, Outlet, useParams } from "react-router";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { sleeperAvatarUrl } from "../../../shared/sleeper/display";
import { MainContainer } from "./MainContainer";
import { LeagueSectionTabs } from "./LeagueSectionTabs";
import { PublishFirstSeason } from "./shell/PublishFirstSeason";
import { useSetLeagueChrome, useSetLeagueChromePhase } from "./shell/leagueChrome";
import { fetchLeagueSummary } from "../../lib/api/discovery";
import { ApiError } from "../../lib/api/parseApiJson";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { fetchLeagueOverview } from "../../lib/api/overview";
import { LeagueSummaryProvider } from "../../lib/league/LeagueSummaryProvider";
import { LeagueOverviewProvider } from "../../lib/league/LeagueOverviewProvider";
import { formatPageTitle } from "../../lib/seo/site";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";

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
  const setLeagueChrome = useSetLeagueChrome();
  const setLeagueChromePhase = useSetLeagueChromePhase();
  const [data, setData] = useState<LeagueSummaryResponse | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const leagueName = data?.league.name?.trim();
  useDocumentTitle(
    leagueName ? formatPageTitle(`${leagueName} — Sleeper Stats`) : undefined,
  );

  useEffect(() => {
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    let warmup: ReturnType<typeof trackPageRequest> | null = null;

    async function load() {
      setLoading(true);
      setError(null);
      setLeagueChromePhase("loading");
      try {
        const summary = await fetchLeagueSummary(leagueId, signal);
        if (cancelled || signal.aborted) return;
        setLeagueChromePhase("ready");
        setData(summary);
        // Warm overview after summary so a heavy assembly cannot starve the shell.
        warmup = trackPageRequest();
        const overview = warmup;
        void fetchLeagueOverview(leagueId, { signal: overview.signal })
          .catch(() => undefined)
          .finally(() => overview.finish());
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        if (err instanceof ApiError) {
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
            message:
              err instanceof Error
                ? err.message
                : "Could not load this league from Sleeper.",
          });
        }
        setData(null);
        setLeagueChromePhase("error");
      } finally {
        request.finish();
        if (!cancelled && !signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      request.abort();
      warmup?.abort();
    };
  }, [leagueId, reloadKey, setLeagueChromePhase]);

  useEffect(() => {
    if (!data || data.league.leagueSeasonId !== leagueId) {
      setLeagueChrome(null);
      return;
    }
    setLeagueChrome({
      leagueId,
      name: data.league.name?.trim() || "Unnamed league",
      leagueType: data.league.leagueType,
      totalRosters: data.league.totalRosters,
      avatarUrl: data.league.avatarUrl ?? sleeperAvatarUrl(data.league.avatar),
      firstSeason: null,
    });
    return () => setLeagueChrome(null);
  }, [data, leagueId, setLeagueChrome]);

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
        <PublishFirstSeason leagueId={leagueId} />
        <LeagueSectionTabs leagueId={leagueId} />
        <MainContainer>
          <Outlet />
        </MainContainer>
      </LeagueOverviewProvider>
    </LeagueSummaryProvider>
  );
}
