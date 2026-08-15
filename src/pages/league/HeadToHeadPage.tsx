import { useEffect, useMemo } from "react";
import { useParams, useSearchParams } from "react-router";
import type { H2hBoardSort, H2hManagerOption } from "../../../shared/api/h2h";
import { H2hBoardPanel } from "../../components/league/H2hBoardPanel";
import { H2hComparePanel } from "../../components/league/H2hComparePanel";
import { H2hSeriesPanel } from "../../components/league/H2hSeriesPanel";
import { TopRivalries } from "../../components/league/TopRivalries";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { Select } from "../../components/ui/Select";
import { managerLabel } from "../../lib/format/managerLabel";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function HeadToHeadPage() {
  const { leagueId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { overview, loading: overviewLoading, error: overviewError, reload } =
    useLeagueOverview();

  const managers: H2hManagerOption[] = (overview?.managers ?? []).map((m) => ({
    managerId: m.managerId,
    displayName: m.displayName,
    username: m.username,
    membershipStatus: m.membershipStatus,
  }));

  const managerA = searchParams.get("managerA") ?? "";
  const managerB = searchParams.get("managerB") ?? "";
  const boardFocus = searchParams.get("board") ?? managerA;
  const boardSort = (searchParams.get("sort") as H2hBoardSort) || "strongest_rivalry";

  useEffect(() => {
    if (!overview || searchParams.get("managerA") || managers.length === 0) return;
    const next = new URLSearchParams(searchParams);
    next.set("managerA", managers[0]!.managerId);
    if (managers[1]) next.set("managerB", managers[1].managerId);
    next.set("board", managers[0]!.managerId);
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed params once when overview arrives
  }, [overview, leagueId]);

  const selectOptions = useMemo(
    () =>
      managers.map((m) => ({
        value: m.managerId,
        label: `${managerLabel(m)}${m.membershipStatus === "former" ? " (alumni)" : ""}`,
      })),
    [managers],
  );

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  if (overviewLoading) return <LoadingState label="Loading H2H managers" />;
  if (overviewError) {
    return (
      <ErrorState title="H2H unavailable" message={overviewError} onRetry={reload} />
    );
  }
  if (managers.length < 2) {
    return (
      <EmptyState
        title="Not enough managers"
        description="Need at least two managers in this league history for head-to-head."
      />
    );
  }

  const topRivalries = overview?.topRivalries ?? [];

  return (
    <div className="space-y-10">
      {topRivalries.length > 0 ? (
        <section className="space-y-4">
          <SectionHeader
            title="Most meetings"
            description="Regular-season H2H"
          />
          <TopRivalries
            rivalries={topRivalries}
            onSelect={(managerAId, managerBId) => {
              const next = new URLSearchParams(searchParams);
              next.set("managerA", managerAId);
              next.set("managerB", managerBId);
              setSearchParams(next);
            }}
          />
        </section>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Manager A"
          value={managerA}
          onChange={(event) => updateParam("managerA", event.target.value)}
          options={selectOptions}
        />
        <Select
          label="Manager B"
          value={managerB}
          onChange={(event) => updateParam("managerB", event.target.value)}
          options={selectOptions}
        />
      </div>

      {managerA && managerB && managerA !== managerB ? (
        <H2hSeriesPanel leagueId={leagueId} managerA={managerA} managerB={managerB} />
      ) : (
        <EmptyState
          title="Pick two managers"
          description="Choose Manager A and Manager B to load the series."
        />
      )}

      <H2hBoardPanel
        leagueId={leagueId}
        managers={managers}
        focusId={boardFocus || managerA}
        sort={boardSort}
        onFocusChange={(value) => updateParam("board", value)}
        onSortChange={(value) => updateParam("sort", value)}
        onSelectOpponent={(opponentId) => {
          const next = new URLSearchParams(searchParams);
          next.set("managerA", boardFocus || managerA);
          next.set("managerB", opponentId);
          setSearchParams(next);
        }}
      />

      <H2hComparePanel leagueId={leagueId} managers={managers} />
    </div>
  );
}
