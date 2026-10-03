import { useCallback } from "react";
import { MainContainer } from "../../components/layout/MainContainer";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { fetchLineup } from "../../lib/api/lineup";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { LineupBoard } from "./lineup/LineupBoard";
import { useOpenLeagueRefresh } from "./useOpenLeagueRefresh";

export function LineupPage() {
  useDocumentTitle(formatPageTitle("Lineup"));
  const fetchAll = useCallback(() => fetchLineup(), []);
  const fetchOne = useCallback((leagueId: string) => fetchLineup(leagueId), []);
  const { data, error, loading, retry, onSelect } = useOpenLeagueRefresh(
    fetchAll,
    fetchOne,
    "Could not check lineups.",
  );

  return (
    <MainContainer className="max-w-3xl space-y-4">
      {loading ? <LoadingState label="Checking lineups" /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={retry} /> : null}
      {!loading && data ? <LineupBoard data={data} onSelect={onSelect} /> : null}
    </MainContainer>
  );
}
