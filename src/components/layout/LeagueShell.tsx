import { useEffect, useState } from "react";
import { Link, Outlet, useParams } from "react-router";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { sleeperAvatarUrl } from "../../../shared/sleeper/display";
import { MainContainer } from "./MainContainer";
import { LeagueAvatar } from "./LeagueAvatar";
import { leagueMetaLine } from "./leagueIdentity";
import { LeagueSectionTabs } from "./LeagueSectionTabs";
import { useLeagueChrome } from "./shell/leagueChrome";
import { PublishFirstSeason } from "./shell/PublishFirstSeason";
import { useSetLeagueChrome, useSetLeagueChromePhase } from "./shell/leagueChrome";
import { fetchLeagueSummary } from "../../lib/api/discovery";
import { ApiError } from "../../lib/api/parseApiJson";
import { fetchLeagueOverview } from "../../lib/api/overview";
import { startPageRequest } from "../../lib/pageLoad";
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
  const chrome = useLeagueChrome();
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

    async function load() {
      const finish = startPageRequest();
      setLoading(true);
      setError(null);
      setLeagueChromePhase("loading");
      try {
        const summary = await fetchLeagueSummary(leagueId);
        if (!cancelled) {
          setLeagueChromePhase("ready");
          setData(summary);
        }
        // Warm overview after summary so a heavy assembly cannot starve the shell.
        void fetchLeagueOverview(leagueId).catch(() => undefined);
      } catch (err) {
        if (cancelled) return;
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
        finish();
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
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

  const firstSeason = chrome?.leagueId === leagueId ? chrome.firstSeason : null;
  const identity = {
    leagueId,
    name: data.league.name?.trim() || "Unnamed league",
    leagueType: data.league.leagueType,
    totalRosters: data.league.totalRosters,
    avatarUrl: data.league.avatarUrl ?? sleeperAvatarUrl(data.league.avatar),
    firstSeason,
  };
  const meta = leagueMetaLine(identity);

  return (
    <LeagueSummaryProvider value={data}>
      <LeagueOverviewProvider leagueId={leagueId}>
        <PublishFirstSeason leagueId={leagueId} />
        <div className="league-frame">
          <div className="flex items-center gap-3 px-5 pt-[18px] pb-4 min-[900px]:px-10 min-[900px]:pt-[22px] min-[900px]:pb-[18px]">
            <LeagueAvatar name={identity.name} url={identity.avatarUrl} size={44} />
            <div className="min-w-0 flex-1">
              <h1 className="font-display truncate text-[18px] font-bold tracking-[-0.02em] text-(--text-primary) min-[900px]:text-[20px]">
                {identity.name}
              </h1>
              {meta ? (
                <p className="mt-[3px] truncate text-[13px] text-(--text-secondary)">
                  {meta}
                </p>
              ) : null}
            </div>
          </div>
          <LeagueSectionTabs leagueId={leagueId} />
          <MainContainer className="league-page">
            <Outlet />
          </MainContainer>
        </div>
      </LeagueOverviewProvider>
    </LeagueSummaryProvider>
  );
}
