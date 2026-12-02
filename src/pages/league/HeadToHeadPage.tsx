import { useContext, useEffect, useMemo, useRef } from "react";
import { useParams, useSearchParams } from "react-router";
import type { H2hBoardSort } from "../../../shared/api/h2h";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { H2hBoardPanel } from "../../components/league/H2hBoardPanel";
import { H2hSeriesPanel } from "../../components/league/H2hSeriesPanel";
import { H2hUnderlineNav } from "../../components/league/H2hUnderlineNav";
import { H2hVersusHero } from "../../components/league/H2hVersusHero";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { AuthContext } from "../../lib/auth/authContextObject";
import { pinFocusManager, readFocusUserId } from "../../lib/discovery/focusUser";
import { managerSelectOptions } from "../../lib/h2h/managerSelectOptions";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

type H2hView = "matchup" | "board";

const BOARD_SORTS = new Set<H2hBoardSort>([
  "strongest_rivalry",
  "closest_record",
  "most_meetings",
  "most_playoff_meetings",
  "largest_advantage",
]);

function parseView(raw: string | null): H2hView {
  return raw === "board" ? "board" : "matchup";
}

function parseSort(raw: string | null): H2hBoardSort {
  if (raw && BOARD_SORTS.has(raw as H2hBoardSort)) return raw as H2hBoardSort;
  return "strongest_rivalry";
}

const EMPTY_MANAGERS: DirectoryManagerCard[] = [];

/** Shell pads the outlet 32px. Pull up so the view row sits 20px / 24px under the section tabs. */
const pageClass = "-mt-3 min-[900px]:-mt-2";

export function HeadToHeadPage() {
  const { leagueId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    overview,
    loading: overviewLoading,
    error: overviewError,
    reload,
  } = useLeagueOverview();

  const auth = useContext(AuthContext);
  const managers = overview?.managers ?? EMPTY_MANAGERS;
  const viewerId =
    auth?.status === "signedIn" ? (auth.me?.sleeper?.userId ?? null) : null;
  const focusUserId = readFocusUserId();
  const pinnedUserId =
    viewerId && managers.some((manager) => manager.managerId === viewerId)
      ? viewerId
      : focusUserId;
  const cards = useMemo(
    () => new Map(managers.map((manager) => [manager.managerId, manager])),
    [managers],
  );

  const managerA = searchParams.get("managerA") ?? "";
  const managerB = searchParams.get("managerB") ?? "";
  const view = parseView(searchParams.get("view"));
  const boardFocus = searchParams.get("board") ?? managerA;
  const boardSort = parseSort(searchParams.get("sort"));

  const seededLeagueId = useRef<string | null>(null);

  useEffect(() => {
    if (seededLeagueId.current === leagueId) return;
    if (!overview || managers.length === 0) return;
    if (auth?.status === "loading") return;
    seededLeagueId.current = leagueId;

    if (searchParams.get("managerA")) return;

    const viewer =
      auth?.status === "signedIn" ? (auth.me?.sleeper?.userId ?? null) : null;
    const viewerInLeague = Boolean(
      viewer && managers.some((manager) => manager.managerId === viewer),
    );
    const next = new URLSearchParams(searchParams);

    if (viewerInLeague && viewer) {
      const opponent = managers.find(
        (manager) => manager.managerId !== viewer,
      )?.managerId;
      next.set("managerA", viewer);
      if (opponent) next.set("managerB", opponent);
      next.set("board", viewer);
      setSearchParams(next, { replace: true });
      return;
    }

    const pinned = pinFocusManager(managers, readFocusUserId());
    const focusId = pinned[0]!.managerId;
    const opponentId = pinned.find((manager) => manager.managerId !== focusId)?.managerId;
    next.set("managerA", focusId);
    if (opponentId) next.set("managerB", opponentId);
    next.set("board", focusId);
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed once per league
  }, [overview, leagueId, auth?.status, auth?.me?.sleeper?.userId]);

  const selectOptions = useMemo(
    () => managerSelectOptions(managers, pinnedUserId),
    [managers, pinnedUserId],
  );

  function patchParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next);
  }

  function swapManagers() {
    patchParams({ managerA: managerB, managerB: managerA });
  }

  if (overviewLoading) {
    return (
      <div className={pageClass}>
        <LoadingState label="Loading H2H managers" />
      </div>
    );
  }
  if (overviewError) {
    return (
      <div className={pageClass}>
        <ErrorState title="H2H unavailable" message={overviewError} onRetry={reload} />
      </div>
    );
  }
  if (managers.length < 2) {
    return (
      <div className={pageClass}>
        <EmptyState
          title="Not enough managers"
          description="Need at least two managers in this league history for head-to-head."
        />
      </div>
    );
  }

  return (
    <div className={pageClass}>
      <H2hUnderlineNav
        label="Head-to-head views"
        value={view}
        onChange={(id) => patchParams({ view: id })}
        gap="views"
        items={[
          { id: "matchup", label: "Matchup" },
          { id: "board", label: "Rivalry board" },
        ]}
      />
      {view === "board" ? (
        <H2hBoardPanel
          leagueId={leagueId}
          managerOptions={selectOptions}
          cards={cards}
          focusId={boardFocus || managerA}
          sort={boardSort}
          onFocusChange={(value) => patchParams({ board: value })}
          onSortChange={(value) => patchParams({ sort: value })}
          onSelectOpponent={(opponentId) => {
            patchParams({
              managerA: boardFocus || managerA,
              managerB: opponentId,
              view: "matchup",
            });
          }}
        />
      ) : (
        <MatchupTab
          leagueId={leagueId}
          managerA={managerA}
          managerB={managerB}
          selectOptions={selectOptions}
          cards={cards}
          onChangeA={(value) => patchParams({ managerA: value })}
          onChangeB={(value) => patchParams({ managerB: value })}
          onSwap={swapManagers}
        />
      )}
    </div>
  );
}

function MatchupTab({
  leagueId,
  managerA,
  managerB,
  selectOptions,
  cards,
  onChangeA,
  onChangeB,
  onSwap,
}: {
  leagueId: string;
  managerA: string;
  managerB: string;
  selectOptions: Array<{ value: string; label: string; group?: string }>;
  cards: Map<string, DirectoryManagerCard>;
  onChangeA: (value: string) => void;
  onChangeB: (value: string) => void;
  onSwap: () => void;
}) {
  const validPair = Boolean(managerA && managerB && managerA !== managerB);
  const hero = (
    <H2hVersusHero
      managerA={versusSideFromCard(managerA, cards)}
      managerB={versusSideFromCard(managerB, cards)}
      managerAId={managerA}
      managerBId={managerB}
      options={selectOptions}
      onChangeA={onChangeA}
      onChangeB={onChangeB}
      onSwap={onSwap}
    />
  );

  if (!validPair) {
    return (
      <div className="space-y-6">
        {hero}
        <EmptyState
          title="Pick two managers"
          description="Choose both sides of the matchup to load the series."
        />
      </div>
    );
  }

  return (
    <H2hSeriesPanel
      leagueId={leagueId}
      managerA={managerA}
      managerB={managerB}
      cards={cards}
      selectOptions={selectOptions}
      onChangeA={onChangeA}
      onChangeB={onChangeB}
      onSwap={onSwap}
    />
  );
}
