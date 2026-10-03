import { useCallback } from "react";
import { MainContainer } from "../../components/layout/MainContainer";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { fetchInjuries } from "../../lib/api/injuries";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { InjuriesBoard } from "./injuries/InjuriesBoard";
import { useOpenLeagueRefresh } from "./useOpenLeagueRefresh";

export function InjuriesPage() {
  useDocumentTitle(formatPageTitle("Injuries"));
  const fetchAll = useCallback(() => fetchInjuries(), []);
  const fetchOne = useCallback((leagueId: string) => fetchInjuries(leagueId), []);
  const { data, error, loading, retry, onSelect } = useOpenLeagueRefresh(
    fetchAll,
    fetchOne,
    "Could not check injuries.",
  );

  return (
    <MainContainer className="max-w-3xl space-y-4">
      {loading ? <LoadingState label="Checking injuries" /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={retry} /> : null}
      {!loading && data ? <InjuriesBoard data={data} onSelect={onSelect} /> : null}
    </MainContainer>
  );
}
