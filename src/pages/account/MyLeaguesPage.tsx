import { useEffect, useState } from "react";
import { Link2 } from "lucide-react";
import type { DiscoveryResponse } from "../../../shared/api/discovery";
import { SleeperUsernameForm } from "../../components/account/SleeperUsernameForm";
import { LeagueNotes } from "../../components/discovery/discoveryList";
import { IconWell } from "../../components/ui/IconWell";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { MainContainer } from "../../components/layout/MainContainer";
import { fetchDiscoveryByUserId } from "../../lib/api/discovery";
import { ApiError } from "../../lib/api/parseApiJson";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { useAuth } from "../../lib/auth/useAuth";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { BigBoard } from "../home/BigBoard";
import "../home/home.css";

export function MyLeaguesPage() {
  useDocumentTitle(formatPageTitle("My leagues"));
  const { me } = useAuth();
  const sleeperUserId = me?.sleeper?.userId ?? null;
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [accountId, setAccountId] = useState(sleeperUserId);
  if (accountId !== sleeperUserId) {
    setAccountId(sleeperUserId);
    setResult(null);
    setError(null);
  }
  const loading = Boolean(sleeperUserId) && result == null && error == null;

  useEffect(() => {
    if (!sleeperUserId) return;
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    fetchDiscoveryByUserId(sleeperUserId, signal)
      .then((discovery) => {
        if (!cancelled && !signal.aborted) setResult(discovery);
      })
      .catch((err: unknown) => {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setError(err instanceof ApiError ? err.message : "Couldn't load your leagues.");
      })
      .finally(() => request.finish());
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [attempt, sleeperUserId]);

  if (!me?.sleeper) {
    return (
      <MainContainer className="max-w-md px-5 py-7">
        <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
          <IconWell icon={Link2} tone="accent" size="lg" />
          <h2 className="font-display mt-4 text-[19px] font-extrabold text-(--text-primary)">
            Link Sleeper to see your leagues
          </h2>
          <p className="mt-2 text-sm leading-[1.45] text-(--text-secondary)">
            Add your Sleeper username once and your leagues show up here and in the menu.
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
      <div className="home-account">
        {loading ? <LoadingState label="Loading your leagues" /> : null}
        {error ? (
          <ErrorState
            message={error}
            onRetry={() => {
              setResult(null);
              setError(null);
              setAttempt((value) => value + 1);
            }}
          />
        ) : null}
        {result ? (
          <>
            <h1 className="sr-only">My leagues</h1>
            <BigBoard
              host={null}
              leagues={result.leagues}
              user={result.user}
              introduce={false}
              fromHeight={0}
              still
            />
            <LeagueNotes notes={result.notes} />
          </>
        ) : null}
      </div>
    </MainContainer>
  );
}
