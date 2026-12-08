import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import type { H2hPreviewResponse } from "../../../shared/api/h2h";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { H2hMeetingsCard } from "../league/H2hMeetingsCard";
import { H2hUnderlineNav } from "../league/H2hUnderlineNav";
import { H2hVersusHero } from "../league/H2hVersusHero";
import { SeriesStatStrip } from "../league/H2hSeriesPanel";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { fetchH2hPreview, H2hApiError } from "../../lib/api/h2h";
import { rememberReturnTo } from "../../lib/auth/returnTo";
import { startPageRequest } from "../../lib/pageLoad";
import { SessionGate } from "./SignInPrompt";
import { pinFocusManager } from "../../lib/discovery/focusUser";
import { usePinnedUserIds } from "../../lib/discovery/usePinnedUserIds";
import { managerSelectOptions } from "../../lib/h2h/managerSelectOptions";
import { previewStatItems } from "../../lib/h2h/seriesStatItems";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

const EMPTY_MANAGERS: DirectoryManagerCard[] = [];

/** Shell pads the outlet 32px. Pull up so the view row sits 20px / 24px under the section tabs. */
const pageClass = "-mt-3 min-[900px]:-mt-2";

const PREVIEW_SECTIONS = [
  { id: "meetings" as const, label: "Meetings" },
  { id: "notables" as const, label: "Notables" },
  { id: "score" as const, label: "Rivalry score" },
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
  const pinnedUserIds = usePinnedUserIds();
  const cards = useMemo(
    () => new Map(managers.map((manager) => [manager.managerId, manager])),
    [managers],
  );
  const managerA = searchParams.get("managerA") ?? "";
  const managerB = searchParams.get("managerB") ?? "";
  const selectOptions = useMemo(
    () => managerSelectOptions(managers, pinnedUserIds),
    [managers, pinnedUserIds],
  );

  useEffect(() => {
    if (!overview || searchParams.get("managerA") || managers.length === 0) return;
    const pinned = pinFocusManager(managers, pinnedUserIds);
    const focusId = pinned[0]!.managerId;
    const opponentId = pinned.find((manager) => manager.managerId !== focusId)?.managerId;
    const next = new URLSearchParams(searchParams);
    next.set("managerA", focusId);
    if (opponentId) next.set("managerB", opponentId);
    next.set("board", focusId);
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed params once when overview arrives
  }, [overview, leagueId, pinnedUserIds]);

  const [preview, setPreview] = useState<H2hPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (!managerA || !managerB || managerA === managerB) return;
    let cancelled = false;
    async function load() {
      const finish = startPageRequest();
      setPreviewLoading(true);
      setPreviewError(null);
      try {
        const next = await fetchH2hPreview(leagueId, managerA, managerB);
        if (!cancelled) setPreview(next);
      } catch (err) {
        if (!cancelled) {
          setPreview(null);
          setPreviewError(
            err instanceof H2hApiError ? err.message : "Could not load series.",
          );
        }
      } finally {
        finish();
        if (!cancelled) setPreviewLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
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
    body = (
      <div
        inert
        aria-hidden="true"
        className="pointer-events-none relative pb-2 select-none"
      >
        <H2hUnderlineNav
          label="Head-to-head views"
          value="matchup"
          onChange={() => undefined}
          gap="views"
          items={[
            { id: "matchup", label: "Matchup" },
            { id: "board", label: "Rivalry board" },
          ]}
        />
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
        <H2hUnderlineNav
          label="Matchup sections"
          value="meetings"
          onChange={() => undefined}
          gap="sections"
          items={PREVIEW_SECTIONS}
        />
        {preview.latestMeeting ? (
          <H2hMeetingsCard
            meetings={[preview.latestMeeting]}
            gameCount={preview.meetingCount}
            paging={false}
          />
        ) : null}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-b from-transparent to-(--background)" />
      </div>
    );
  }

  const peeking =
    Boolean(preview) && !overviewLoading && !previewLoading && !previewError;

  return (
    <div className={pageClass}>
      {body}
      <H2hSignInCall overlap={peeking} />
    </div>
  );
}

function H2hSignInCall({ overlap }: { overlap: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div
      className={
        overlap
          ? "relative z-10 -mt-6 px-0 pt-9 pb-7 text-center"
          : "relative z-10 mt-8 px-0 py-7 text-center"
      }
      style={
        overlap
          ? {
              background:
                "linear-gradient(to bottom, transparent 0, var(--background) 28px)",
            }
          : undefined
      }
    >
      <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-(--text-primary)">
        Sign in to view more
      </h2>
      <button
        type="button"
        className="font-display mx-auto mt-4.5 block h-11 w-full max-w-70 rounded-md bg-(--accent) text-[15px] font-bold text-(--accent-contrast)"
        onClick={() => {
          rememberReturnTo(`${location.pathname}${location.search}`);
          navigate("/sign-in");
        }}
      >
        Sign in
      </button>
    </div>
  );
}
