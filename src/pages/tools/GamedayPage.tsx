import { useCallback, useEffect, useRef, useState } from "react";
import type { GamedayReport, GamedayResponse } from "../../../shared/api/gameday";
import { GAMEDAY_PAGE_SIZE } from "../../../shared/api/gameday";
import { MainContainer } from "../../components/layout/MainContainer";
import { ToolResult } from "../../components/tools/ToolResult";
import { fetchGameday } from "../../lib/api/gameday";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { GamedayBoard } from "./gameday/GamedayBoard";
import { useGamedayRefresh } from "./gameday/useGamedayRefresh";

function chunk<T>(items: readonly T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    groups.push(items.slice(index, index + size));
  }
  return groups;
}

function patchSide(current: GamedayReport["you"], next: GamedayReport["you"]) {
  const byId = new Map(next.players.map((player) => [player.playerId, player]));
  return {
    ...current,
    points: next.points,
    live: next.live,
    left: next.left,
    players: current.players.flatMap((player) => {
      const updated = byId.get(player.playerId);
      if (!updated) return [];
      return [{ ...player, points: updated.points, live: updated.live }];
    }),
  };
}

function patchReport(current: GamedayReport, next: GamedayReport): GamedayReport {
  return {
    ...current,
    diff: next.diff,
    median: next.median,
    you: patchSide(current.you, next.you),
    opponent: patchSide(current.opponent, next.opponent),
  };
}

export function GamedayPage() {
  useDocumentTitle(formatPageTitle("Gameday"));
  const [data, setData] = useState<GamedayResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const extra = useRef<AbortController[]>([]);

  useEffect(() => {
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    void fetchGameday({ signal })
      .then((result) => {
        if (!cancelled && !signal.aborted) setData(result);
      })
      .catch((caught: unknown) => {
        if (cancelled || isPageAbort(caught) || signal.aborted) return;
        setData(null);
        setError(caught instanceof Error ? caught.message : "Could not load gameday.");
      })
      .finally(() => {
        request.finish();
        if (!cancelled && !signal.aborted) setLoading(false);
      });
    const controllers = extra.current;
    return () => {
      cancelled = true;
      request.abort();
      for (const controller of controllers) controller.abort();
    };
  }, [attempt]);

  const shownKey = data?.reports.map((report) => report.leagueId).join(",") ?? "";

  const refresh = useCallback(() => {
    const ids = shownKey ? shownKey.split(",") : [];
    if (ids.length === 0) return;
    const controller = new AbortController();
    extra.current.push(controller);
    const signal = controller.signal;
    void Promise.all(
      chunk(ids, GAMEDAY_PAGE_SIZE).map((leagueIds) =>
        fetchGameday({ leagueIds, fresh: true, signal }),
      ),
    )
      .then((pages) => {
        if (signal.aborted) return;
        const incoming = new Map(
          pages.flatMap((page) =>
            page.reports.map((report) => [report.leagueId, report]),
          ),
        );
        const latest = pages[pages.length - 1];
        if (!latest) return;
        setData((current) => {
          if (!current) return current;
          return {
            ...current,
            checkedAt: latest.checkedAt,
            firstKickoff: latest.firstKickoff,
            slateFinal: latest.slateFinal,
            reports: current.reports.map((report) => {
              const next = incoming.get(report.leagueId);
              return next ? patchReport(report, next) : report;
            }),
          };
        });
      })
      .catch(() => {
        // Keep the scoreboard already on screen.
      });
  }, [shownKey]);

  useGamedayRefresh(
    data != null && !loading,
    data?.firstKickoff ?? null,
    data?.slateFinal ?? true,
    shownKey,
    refresh,
  );

  const showMore = useCallback(() => {
    if (!data || loadingMore) return;
    const shown = new Set(data.reports.map((report) => report.leagueId));
    const nextIds = data.leagues
      .filter((league) => !shown.has(league.leagueId))
      .slice(0, GAMEDAY_PAGE_SIZE)
      .map((league) => league.leagueId);
    if (nextIds.length === 0) return;
    setLoadingMore(true);
    setMoreError(null);
    const controller = new AbortController();
    extra.current.push(controller);
    const signal = controller.signal;
    void fetchGameday({ leagueIds: nextIds, signal })
      .then((page) => {
        if (signal.aborted) return;
        setData((current) => {
          if (!current) return page;
          const have = new Set(current.reports.map((report) => report.leagueId));
          return {
            ...current,
            checkedAt: page.checkedAt,
            firstKickoff: page.firstKickoff,
            slateFinal: page.slateFinal,
            reports: [
              ...current.reports,
              ...page.reports.filter((report) => !have.has(report.leagueId)),
            ],
          };
        });
      })
      .catch((caught: unknown) => {
        if (isPageAbort(caught) || signal.aborted) return;
        setMoreError(
          caught instanceof Error ? caught.message : "Could not load more leagues.",
        );
      })
      .finally(() => setLoadingMore(false));
  }, [data, loadingMore]);

  return (
    <MainContainer className="max-w-3xl space-y-4">
      <ToolResult
        loading={loading && !data}
        loadingLabel="Loading gameday"
        error={!data ? error : null}
        onRetry={() => {
          setLoading(true);
          setError(null);
          setAttempt((value) => value + 1);
        }}
        data={data}
      >
        {(board) => (
          <>
            <GamedayBoard
              week={board.week}
              date={board.date}
              leagues={board.leagues}
              reports={board.reports}
              loadingMore={loadingMore}
              onShowMore={showMore}
            />
            {moreError ? <p className="text-sm text-(--danger)">{moreError}</p> : null}
          </>
        )}
      </ToolResult>
    </MainContainer>
  );
}
