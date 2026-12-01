import { useEffect, useState } from "react";
import { Link2 } from "lucide-react";
import type { PortfolioResponse } from "../../../shared/api/portfolio";
import { SleeperUsernameForm } from "../../components/account/SleeperUsernameForm";
import { MainContainer } from "../../components/layout/MainContainer";
import { PortfolioPanel } from "../../components/portfolio/PortfolioPanel";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { IconWell } from "../../components/ui/IconWell";
import { LoadingState } from "../../components/ui/LoadingState";
import { PortfolioApiError, fetchUserPortfolio } from "../../lib/api/portfolio";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { useAuth } from "../../lib/auth/useAuth";
import { formatPageTitle } from "../../lib/seo/site";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";

export function PortfolioPage() {
  useDocumentTitle(formatPageTitle("Portfolio"));
  const { me } = useAuth();
  const sleeperUserId = me?.sleeper?.userId ?? null;

  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(sleeperUserId));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const userId = sleeperUserId;
    if (!userId) return;
    const portfolioUserId = userId;
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const next = await fetchUserPortfolio(portfolioUserId, signal);
        if (cancelled || signal.aborted) return;
        setPortfolio(next);
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setPortfolio(null);
        setError(
          err instanceof PortfolioApiError
            ? err.message
            : "Could not load your portfolio.",
        );
      } finally {
        request.finish();
        if (!cancelled && !signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [sleeperUserId, attempt]);

  if (!sleeperUserId) {
    return (
      <MainContainer className="max-w-md px-5 py-7">
        <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
          <IconWell icon={Link2} tone="accent" size="lg" />
          <h2 className="font-display mt-4 text-[19px] font-extrabold text-(--text-primary)">
            Link Sleeper to see your portfolio
          </h2>
          <p className="mt-2 text-sm leading-[1.45] text-(--text-secondary)">
            Add your Sleeper username once and your players across leagues show up here.
          </p>
          <div className="mt-6 w-full text-left">
            <SleeperUsernameForm afterSave="stay" />
          </div>
        </div>
      </MainContainer>
    );
  }

  return (
    <MainContainer>
      {loading ? <LoadingState label="Loading portfolio" /> : null}
      {!loading && error ? (
        <ErrorState
          title="Portfolio unavailable"
          message={error}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      ) : null}
      {!loading && portfolio && portfolio.leagues.length > 0 ? (
        <PortfolioPanel
          leaguesDiscovered={portfolio.coverage.leaguesDiscovered}
          coverageDisclosure={portfolio.coverage.disclosure}
          shares={portfolio.shares}
        />
      ) : null}
      {!loading && portfolio && portfolio.leagues.length === 0 ? (
        <EmptyState
          title="Portfolio unavailable"
          description="Portfolio needs at least one current league."
        />
      ) : null}
    </MainContainer>
  );
}
