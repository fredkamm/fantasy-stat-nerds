import { useCallback } from "react";
import { MainContainer } from "../../components/layout/MainContainer";
import { ToolResult } from "../../components/tools/ToolResult";
import { fetchLineup } from "../../lib/api/lineup";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { LineupBoard } from "./lineup/LineupBoard";
import { useOpenLeagueRefresh } from "./useOpenLeagueRefresh";

export function LineupPage() {
  useDocumentTitle(formatPageTitle("Lineup"));
  const fetchAll = useCallback(
    (signal: AbortSignal) => fetchLineup(undefined, signal),
    [],
  );
  const fetchOne = useCallback(
    (leagueId: string, signal: AbortSignal) => fetchLineup(leagueId, signal),
    [],
  );
  const { data, error, loading, retry, onSelect } = useOpenLeagueRefresh(
    fetchAll,
    fetchOne,
    "Could not check lineups.",
  );

  return (
    <MainContainer className="max-w-3xl space-y-4">
      <ToolResult
        loading={loading}
        loadingLabel="Checking lineups"
        error={error}
        onRetry={retry}
        data={data}
      >
        {(lineup) => <LineupBoard data={lineup} onSelect={onSelect} />}
      </ToolResult>
    </MainContainer>
  );
}
