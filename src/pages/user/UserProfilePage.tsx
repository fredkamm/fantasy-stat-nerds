import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type { DiscoveryLeagueCard, DiscoveryUser } from "../../../shared/api/discovery";
import type { PortfolioResponse } from "../../../shared/api/portfolio";
import { LeaguesPanel } from "../../components/discovery/LeaguesPanel";
import { PortfolioPanel } from "../../components/portfolio/PortfolioPanel";
import { MainContainer } from "../../components/layout/MainContainer";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { Tabs } from "../../components/ui/Tabs";
import { fetchDiscoveryByUserId } from "../../lib/api/discovery";
import { ApiError } from "../../lib/api/parseApiJson";
import { PortfolioApiError, fetchUserPortfolio } from "../../lib/api/portfolio";
import { initials } from "../../lib/format/managerLabel";
import { rememberFocusUserId } from "../../lib/discovery/focusUser";
import { formatPageTitle } from "../../lib/seo/site";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";

type ProfileTab = "leagues" | "portfolio";

type ProfileShell = {
  user: DiscoveryUser;
  nflSeason: string | null;
  leagues: DiscoveryLeagueCard[];
  notes: string[];
};

function parseProfileTab(raw: string | null): ProfileTab {
  return raw === "portfolio" ? "portfolio" : "leagues";
}

function sumChampionships(leagues: DiscoveryLeagueCard[]): number {
  let total = 0;
  for (const league of leagues) {
    total += league.championships ?? 0;
  }
  return total;
}

function sumRunnerUps(leagues: DiscoveryLeagueCard[]): number {
  let total = 0;
  for (const league of leagues) {
    total += league.runnerUpFinishes ?? 0;
  }
  return total;
}

/** Distinct Sleeper season years this manager appeared on a roster. */
function countParticipationYears(leagues: DiscoveryLeagueCard[]): number {
  const years = new Set<string>();
  for (const league of leagues) {
    for (const season of league.participationSeasons ?? []) {
      if (season.trim()) years.add(season.trim());
    }
  }
  return years.size;
}

function ProfileStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-(--border) bg-(--surface) px-1.5 py-2 text-center sm:px-3 sm:py-2.5">
      <dt className="truncate text-[0.6rem] font-medium tracking-[0.12em] text-(--text-secondary) uppercase sm:text-[0.65rem] sm:tracking-[0.14em]">
        {label}
      </dt>
      <dd className="font-stat mt-0.5 text-lg font-semibold text-(--accent) sm:text-xl">
        {value}
      </dd>
    </div>
  );
}

function mapLoadError(err: unknown): { title: string; message: string } {
  if (err instanceof ApiError || err instanceof PortfolioApiError) {
    if (err.code === "not_found") {
      return {
        title: "User not found",
        message: "That Sleeper user id did not resolve.",
      };
    }
    if (err.code === "unavailable") {
      return {
        title: "Sleeper unavailable",
        message: "Sleeper is temporarily unavailable. Try again shortly.",
      };
    }
    return { title: "Lookup failed", message: err.message };
  }
  return {
    title: "Lookup failed",
    message: "Could not load this Sleeper profile.",
  };
}

export function UserProfilePage() {
  const { userId = "" } = useParams();

  if (!userId) {
    return (
      <MainContainer className="space-y-4">
        <ErrorState title="Missing user" message="No Sleeper user id was provided." />
        <Link to="/" className="min-h-touch inline-flex items-center font-medium">
          Back to username search
        </Link>
      </MainContainer>
    );
  }

  return <UserProfileLoaded userId={userId} />;
}

function UserProfileLoaded({ userId }: { userId: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseProfileTab(searchParams.get("tab"));

  const [shell, setShell] = useState<ProfileShell | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [portfolioLoading, setPortfolioLoading] = useState(true);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const profileLabel =
    shell?.user.username ?? shell?.user.displayName ?? shell?.user.managerId ?? null;
  useDocumentTitle(
    profileLabel ? formatPageTitle(`${profileLabel} — Sleeper Leagues`) : undefined,
  );

  useEffect(() => {
    rememberFocusUserId(userId);
  }, [userId]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setShell(null);
      setPortfolio(null);
      setPortfolioError(null);
      setPortfolioLoading(true);

      const discoveryPromise = fetchDiscoveryByUserId(userId);
      const portfolioPromise = fetchUserPortfolio(userId);

      try {
        const discovery = await discoveryPromise;
        if (cancelled) return;
        setShell({
          user: discovery.user,
          nflSeason: discovery.nflSeason,
          leagues: discovery.leagues,
          notes: discovery.notes,
        });
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        // Discovery failed — still settle the parallel portfolio request so it
        // does not surface as an unhandled rejection.
        void portfolioPromise.catch(() => undefined);
        setError(mapLoadError(err));
        setShell(null);
        setLoading(false);
        setPortfolioLoading(false);
        return;
      }

      try {
        const nextPortfolio = await portfolioPromise;
        if (cancelled) return;
        setPortfolio(nextPortfolio);
        setShell({
          user: nextPortfolio.user,
          nflSeason: nextPortfolio.nflSeason,
          leagues: nextPortfolio.leagues,
          notes: nextPortfolio.notes,
        });
        setPortfolioError(null);
      } catch (err) {
        if (cancelled) return;
        const mapped = mapLoadError(err);
        setPortfolioError(mapped.message);
      } finally {
        if (!cancelled) setPortfolioLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  function setTab(id: string) {
    const next = parseProfileTab(id);
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === "leagues") {
          params.delete("tab");
        } else {
          params.set("tab", next);
        }
        return params;
      },
      { replace: true },
    );
  }

  if (loading) {
    return (
      <MainContainer>
        <LoadingState label="Loading Sleeper profile" />
      </MainContainer>
    );
  }

  if (error) {
    return (
      <MainContainer className="space-y-4">
        <ErrorState
          title={error.title}
          message={error.message}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
        <Link to="/" className="min-h-touch inline-flex items-center font-medium">
          Back to username search
        </Link>
      </MainContainer>
    );
  }

  if (!shell) {
    return null;
  }

  const title = shell.user.username || shell.user.displayName || shell.user.managerId;
  const leagueCount = shell.leagues.length;
  const titles = sumChampionships(shell.leagues);
  const years = countParticipationYears(shell.leagues);
  const runnerUps = sumRunnerUps(shell.leagues);

  const leaguesPanel = <LeaguesPanel leagues={shell.leagues} notes={shell.notes} />;

  let portfolioPanel: ReactNode;
  if (portfolioLoading) {
    portfolioPanel = <LoadingState label="Loading portfolio" />;
  } else if (portfolioError) {
    portfolioPanel = (
      <ErrorState
        title="Portfolio unavailable"
        message={portfolioError}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );
  } else if (portfolio && portfolio.leagues.length > 0) {
    portfolioPanel = (
      <PortfolioPanel
        leaguesDiscovered={portfolio.coverage.leaguesDiscovered}
        coverageDisclosure={portfolio.coverage.disclosure}
        shares={portfolio.shares}
      />
    );
  } else {
    portfolioPanel = (
      <EmptyState
        title="Portfolio unavailable"
        description="Portfolio needs at least one current league."
      />
    );
  }

  return (
    <MainContainer>
      <section className="mb-6">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 sm:gap-x-4">
          {shell.user.avatarUrl ? (
            <img
              src={shell.user.avatarUrl}
              alt=""
              className="row-span-2 size-16 shrink-0 self-center rounded-lg border border-(--border) object-cover sm:size-20"
              width={80}
              height={80}
            />
          ) : (
            <div
              className="font-display row-span-2 flex size-16 shrink-0 items-center justify-center self-center rounded-lg border border-(--border) bg-(--surface) text-xl font-semibold text-(--accent) sm:size-20 sm:text-2xl"
              aria-hidden
            >
              {initials(shell.user.displayName, shell.user.username)}
            </div>
          )}
          <h1 className="font-display min-w-0 truncate text-2xl font-semibold tracking-tight text-(--text-primary) sm:text-3xl">
            {title}
          </h1>
          <dl
            className="grid min-w-0 grid-cols-4 gap-1.5 sm:gap-2"
            role="group"
            aria-label="Profile stats"
          >
            <ProfileStat label="Leagues" value={String(leagueCount)} />
            <ProfileStat label="Titles" value={String(titles)} />
            <ProfileStat label="2nds" value={String(runnerUps)} />
            <ProfileStat label="Years" value={String(years)} />
          </dl>
        </div>
      </section>

      <Tabs
        label="User profile sections"
        value={activeTab}
        onChange={setTab}
        items={[
          { id: "leagues", label: "Leagues", panel: leaguesPanel },
          { id: "portfolio", label: "Portfolio", panel: portfolioPanel },
        ]}
      />
    </MainContainer>
  );
}
