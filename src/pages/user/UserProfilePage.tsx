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
import { DiscoveryApiError, fetchDiscoveryByUserId } from "../../lib/api/discovery";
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

function totalChampionships(leagues: DiscoveryLeagueCard[]): number | null {
  if (leagues.length === 0) return null;
  let total = 0;
  for (const league of leagues) {
    if (league.championships == null) return null;
    total += league.championships;
  }
  return total;
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2 rounded-md border border-(--border) bg-(--surface-elevated) px-3 py-1.5">
      <dt className="text-xs font-medium tracking-[0.12em] text-(--text-secondary) uppercase">
        {label}
      </dt>
      <dd className="font-stat text-sm font-semibold text-(--text-primary)">{value}</dd>
    </div>
  );
}

function mapLoadError(err: unknown): { title: string; message: string } {
  if (err instanceof DiscoveryApiError || err instanceof PortfolioApiError) {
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

  const title = shell.user.displayName || shell.user.username || shell.user.managerId;
  const handle = shell.user.username ? `@${shell.user.username}` : shell.user.managerId;
  const leagueCount = shell.leagues.length;
  const titles = totalChampionships(shell.leagues);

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
      <section className="shadow-soft relative mb-6 overflow-hidden rounded-lg border border-(--border) bg-(--surface) p-5 sm:p-6">
        <div
          className="pointer-events-none absolute -top-28 -right-20 size-72 rounded-full bg-(--accent-soft) blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
          <div className="w-fit shrink-0 rounded-full bg-(--accent-soft) p-1 ring-1 ring-(--accent)">
            {shell.user.avatarUrl ? (
              <img
                src={shell.user.avatarUrl}
                alt=""
                className="size-20 rounded-full object-cover"
                width={80}
                height={80}
              />
            ) : (
              <div
                className="font-display flex size-20 items-center justify-center rounded-full text-2xl font-semibold text-(--accent)"
                aria-hidden
              >
                {initials(shell.user.displayName, shell.user.username)}
              </div>
            )}
          </div>

          <div className="min-w-0 w-full flex-1 space-y-3">
            <div className="min-w-0 space-y-1">
              <h1 className="font-display truncate text-3xl font-semibold tracking-tight text-(--text-primary) sm:text-4xl">
                {title}
              </h1>
              <p className="truncate font-stat text-sm text-(--text-secondary)">
                {handle}
              </p>
            </div>
            <dl className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <StatChip
                label={leagueCount === 1 ? "League" : "Leagues"}
                value={String(leagueCount)}
              />
              {titles != null ? (
                <StatChip label={titles === 1 ? "Title" : "Titles"} value={String(titles)} />
              ) : null}
            </dl>
          </div>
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
