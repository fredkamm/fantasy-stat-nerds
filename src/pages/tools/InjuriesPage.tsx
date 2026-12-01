import { useCallback } from "react";
import { MainContainer } from "../../components/layout/MainContainer";
import { ToolResult } from "../../components/tools/ToolResult";
import { fetchInjuries } from "../../lib/api/injuries";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { InjuriesBoard } from "./injuries/InjuriesBoard";
import { useOpenLeagueRefresh } from "./useOpenLeagueRefresh";

export function InjuriesPage() {
  useDocumentTitle(formatPageTitle("Injuries"));
  const fetchAll = useCallback(
    (signal: AbortSignal) => fetchInjuries(undefined, signal),
    [],
  );
  const fetchOne = useCallback(
    (leagueId: string, signal: AbortSignal) => fetchInjuries(leagueId, signal),
    [],
  );
  const { data, error, loading, retry, onSelect } = useOpenLeagueRefresh(
    fetchAll,
    fetchOne,
    "Could not check injuries.",
  );

  return (
    <MainContainer className="max-w-3xl space-y-4">
      <ToolResult
        loading={loading}
        loadingLabel="Checking injuries"
        error={error}
        onRetry={retry}
        data={data}
      >
        {(injuries) => <InjuriesBoard data={injuries} onSelect={onSelect} />}
      </ToolResult>
    </MainContainer>
  );
}
