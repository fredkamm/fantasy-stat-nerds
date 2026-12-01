import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayoffMachineResponse } from "../../../shared/api/playoffMachine";
import { MainContainer } from "../../components/layout/MainContainer";
import { ToolResult } from "../../components/tools/ToolResult";
import { fetchPlayoffMachine } from "../../lib/api/playoffMachine";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { PlayoffMachineBoard } from "./playoffMachine/PlayoffMachineBoard";

export function PlayoffMachinePage() {
  useDocumentTitle(formatPageTitle("Playoff Machine"));
  const [data, setData] = useState<PlayoffMachineResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const loadedId = useRef<string | null>(null);
  const selectController = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    void fetchPlayoffMachine(undefined, signal)
      .then((result) => {
        if (cancelled || signal.aborted) return;
        loadedId.current = result.leagueId;
        setData(result);
        setSwitchError(null);
        setPendingId(null);
      })
      .catch((caught: unknown) => {
        if (cancelled || isPageAbort(caught) || signal.aborted) return;
        setData(null);
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not load the playoff machine.",
        );
      })
      .finally(() => {
        request.finish();
        if (!cancelled && !signal.aborted) setLoading(false);
      });
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [attempt]);

  useEffect(() => () => selectController.current?.abort(), []);

  const onSelect = useCallback((leagueId: string) => {
    if (loadedId.current === leagueId) return;
    const previous = loadedId.current;
    loadedId.current = leagueId;
    setPendingId(leagueId);
    selectController.current?.abort();
    const controller = new AbortController();
    selectController.current = controller;
    const signal = controller.signal;
    void fetchPlayoffMachine(leagueId, signal)
      .then((result) => {
        if (signal.aborted) return;
        if (loadedId.current !== leagueId && loadedId.current !== result.leagueId) return;
        loadedId.current = result.leagueId;
        setData(result);
        setSwitchError(null);
        setPendingId(null);
      })
      .catch((caught: unknown) => {
        if (isPageAbort(caught) || signal.aborted) return;
        if (loadedId.current !== leagueId) return;
        loadedId.current = previous;
        setPendingId(null);
        setSwitchError(
          caught instanceof Error ? caught.message : "Could not load this league.",
        );
      });
  }, []);

  return (
    <MainContainer className="space-y-4">
      <ToolResult
        loading={loading}
        loadingLabel="Loading playoff machine"
        error={error}
        onRetry={() => {
          setLoading(true);
          setError(null);
          setAttempt((value) => value + 1);
        }}
        data={data}
      >
        {(machine) => (
          <>
            {switchError ? (
              <p className="mb-3 text-sm text-(--danger)">{switchError}</p>
            ) : null}
            <PlayoffMachineBoard
              data={machine}
              pending={pendingId != null && pendingId !== machine.leagueId}
              onSelect={onSelect}
            />
          </>
        )}
      </ToolResult>
    </MainContainer>
  );
}
