import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import type { H2hPreviewResponse } from "../../../shared/api/h2h";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { H2hMeetingsCard } from "../league/H2hMeetingsCard";
import { H2hVersusHero } from "../league/H2hVersusHero";
import { SeriesStatStrip } from "../league/H2hSeriesPanel";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { Tabs } from "../ui/Tabs";
import { fetchH2hPreview, H2hApiError } from "../../lib/api/h2h";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { SessionGate, SignInPrompt } from "./SignInPrompt";
import { pinFocusManager, readFocusUserId } from "../../lib/discovery/focusUser";
import { managerLabel } from "../../lib/format/managerLabel";
import { managerSelectOptions } from "../../lib/h2h/managerSelectOptions";
import { previewStatItems } from "../../lib/h2h/seriesStatItems";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

const EMPTY_MANAGERS: DirectoryManagerCard[] = [];

const PREVIEW_SECTIONS: Array<{
  value: "meetings" | "notables" | "score";
  label: string;
}> = [
  { value: "meetings", label: "Meetings" },
  { value: "notables", label: "Notables" },
  { value: "score", label: "Rivalry score" },
];

export function SignInGate() {
  return <SessionGate locked={<H2hLockedPage />} />;
}

function H2hLockedPage() {
  const { leagueId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    overview,
    loading: overviewLoading,
    error: overviewError,
    reload,
  } = useLeagueOverview();
  const managers = overview?.managers ?? EMPTY_MANAGERS;
  const focusUserId = readFocusUserId();
  const cards = useMemo(
    () => new Map(managers.map((manager) => [manager.managerId, manager])),
    [managers],
  );
  const managerA = searchParams.get("managerA") ?? "";
  const managerB = searchParams.get("managerB") ?? "";
  const selectOptions = useMemo(
    () => managerSelectOptions(managers, focusUserId),
    [managers, focusUserId],
  );

  useEffect(() => {
    if (!overview || searchParams.get("managerA") || managers.length === 0) return;
    const pinned = pinFocusManager(managers, readFocusUserId());
    const focusId = pinned[0]!.managerId;
    const opponentId = pinned.find((manager) => manager.managerId !== focusId)?.managerId;
    const next = new URLSearchParams(searchParams);
    next.set("managerA", focusId);
    if (opponentId) next.set("managerB", opponentId);
    next.set("board", focusId);
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed params once when overview arrives
  }, [overview, leagueId]);

  const [preview, setPreview] = useState<H2hPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (!managerA || !managerB || managerA === managerB) return;
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    async function load() {
      setPreviewLoading(true);
      setPreviewError(null);
      try {
        const next = await fetchH2hPreview(leagueId, managerA, managerB, signal);
        if (cancelled || signal.aborted) return;
        setPreview(next);
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setPreview(null);
        setPreviewError(
          err instanceof H2hApiError ? err.message : "Could not load series.",
        );
      } finally {
        request.finish();
        if (!cancelled && !signal.aborted) setPreviewLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [leagueId, managerA, managerB]);

  let body = null;
  if (overviewLoading || previewLoading) {
    body = <LoadingState label="Loading H2H managers" />;
  } else if (overviewError) {
    body = (
      <ErrorState title="H2H unavailable" message={overviewError} onRetry={reload} />
    );
  } else if (managers.length < 2) {
    body = (
      <EmptyState
        title="Not enough managers"
        description="Need at least two managers in this league history for head-to-head."
      />
    );
  } else if (previewError) {
    body = <ErrorState title="Series failed" message={previewError} />;
  } else if (preview) {
    const nameA = managerLabel(versusSideFromCard(managerA, cards) ?? preview.managerA);
    const nameB = managerLabel(versusSideFromCard(managerB, cards) ?? preview.managerB);
    body = (
      <div inert aria-hidden="true" className="pointer-events-none select-none">
        <Tabs
          label="Head-to-head views"
          value="matchup"
          onChange={() => undefined}
          items={[
            {
              id: "matchup",
              label: "Matchup",
              panel: (
                <div className="relative">
                  <section className="space-y-4">
                    <H2hVersusHero
                      managerA={versusSideFromCard(managerA, cards)}
                      managerB={versusSideFromCard(managerB, cards)}
                      managerAId={managerA}
                      managerBId={managerB}
                      options={selectOptions}
                      onChangeA={() => undefined}
                      onChangeB={() => undefined}
                      onSwap={() => undefined}
                      winsForA={preview.overall.winsForA}
                      winsForB={preview.overall.winsForB}
                      ties={preview.overall.ties}
                      rivalry={preview.rivalry}
                    />
                    <SeriesStatStrip items={previewStatItems(preview)} />
                    <ChipToggleGroup<"meetings" | "notables" | "score">
                      label="Matchup sections"
                      variant="chips"
                      edgeFade
                      value="meetings"
                      onChange={() => undefined}
                      options={PREVIEW_SECTIONS}
                    />
                    {preview.latestMeeting ? (
                      <H2hMeetingsCard
                        meetings={[preview.latestMeeting]}
                        nameA={nameA}
                        nameB={nameB}
                        gameCount={preview.meetingCount}
                      />
                    ) : null}
                  </section>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-b from-transparent to-(--background)" />
                </div>
              ),
            },
            { id: "board", label: "Rivalry board", panel: null },
          ]}
        />
      </div>
    );
  }

  const peeking =
    Boolean(preview) && !overviewLoading && !previewLoading && !previewError;

  return (
    <div className="relative">
      {body}
      <SignInPrompt overlap={peeking} />
    </div>
  );
}
