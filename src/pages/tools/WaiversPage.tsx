import { useCallback } from "react";
import { MainContainer } from "../../components/layout/MainContainer";
import { ToolResult } from "../../components/tools/ToolResult";
import { fetchWaivers } from "../../lib/api/waivers";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { WaiversBoard } from "./waivers/WaiversBoard";
import { useOpenLeagueRefresh } from "./useOpenLeagueRefresh";

export function WaiversPage() {
  useDocumentTitle(formatPageTitle("Waivers"));
  const fetchAll = useCallback(
    (signal: AbortSignal) => fetchWaivers(undefined, signal),
    [],
  );
  const fetchOne = useCallback(
    (leagueId: string, signal: AbortSignal) => fetchWaivers(leagueId, signal),
    [],
  );
  const { data, error, loading, retry, onSelect } = useOpenLeagueRefresh(
    fetchAll,
    fetchOne,
    "Could not check waivers.",
  );

  return (
    <MainContainer className="max-w-3xl space-y-4">
      <ToolResult
        loading={loading}
        loadingLabel="Checking waivers"
        error={error}
        onRetry={retry}
        data={data}
      >
        {(waivers) => <WaiversBoard data={waivers} onSelect={onSelect} />}
      </ToolResult>
    </MainContainer>
  );
}
