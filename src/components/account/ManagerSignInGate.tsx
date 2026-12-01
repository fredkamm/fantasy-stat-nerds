import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { ManagerProfilePreviewResponse } from "../../../shared/api/managerProfile";
import { ManagerCareerStats } from "../league/ManagerCareerStats";
import { ManagerHero } from "../league/ManagerHero";
import { ManagerSeasonsCard } from "../league/ManagerSeasonsCard";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import {
  fetchManagerPreview,
  ManagerProfileApiError,
} from "../../lib/api/managerProfile";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { formatRecord, formatRecordSplit } from "../../lib/format/record";
import { SessionGate, SignInPrompt } from "./SignInPrompt";

const SECTIONS: Array<{
  value: "seasons" | "rivals" | "roster" | "draft";
  label: string;
}> = [
  { value: "seasons", label: "Seasons" },
  { value: "rivals", label: "Rivals" },
  { value: "roster", label: "Roster" },
  { value: "draft", label: "Draft" },
];

export function ManagerSignInGate() {
  return <SessionGate locked={<ManagerLockedPage />} />;
}

function ManagerLockedPage() {
  const { leagueId = "", managerId = "" } = useParams();
  const [preview, setPreview] = useState<ManagerProfilePreviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!leagueId || !managerId) return;
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const next = await fetchManagerPreview(leagueId, managerId, signal);
        if (cancelled || signal.aborted) return;
        setPreview(next);
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setPreview(null);
        setError(
          err instanceof ManagerProfileApiError
            ? err.message
            : "Could not load manager profile.",
        );
      } finally {
        request.finish();
        if (!cancelled && !signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [leagueId, managerId]);

  let body = null;
  if (!leagueId || !managerId) {
    body = (
      <ErrorState
        title="Missing manager"
        message="League id and manager id are required for this profile."
      />
    );
  } else if (loading) {
    body = <LoadingState label="Loading manager profile" />;
  } else if (error) {
    body = <ErrorState title="Manager profile failed" message={error} />;
  } else if (preview) {
    const railItems = [
      ...formatRecordSplit(preview.career.regularSeason, preview.career.medianRecord),
      { label: "Playoffs", value: formatRecord(preview.career.playoff) },
      { label: "Missed PO", value: preview.career.missedPlayoffs },
      { label: "Points", value: preview.career.pointsFor.toFixed(1) },
    ];
    body = (
      <div inert aria-hidden="true" className="pointer-events-none select-none">
        <div className="relative space-y-8">
          <ManagerHero
            displayName={preview.displayName}
            username={preview.username}
            teamName={preview.teamName}
            managerId={preview.managerId}
            avatarUrl={preview.avatarUrl}
            membershipStatus={preview.membershipStatus}
            awards={preview.awards}
            seasonsParticipated={preview.seasonsParticipated}
          />
          <div className="space-y-3">
            <ManagerCareerStats items={railItems} />
            <ChipToggleGroup<"seasons" | "rivals" | "roster" | "draft">
              label="Manager sections"
              variant="chips"
              edgeFade
              value="seasons"
              onChange={() => undefined}
              options={SECTIONS}
            />
            {preview.latestSeason ? (
              <ManagerSeasonsCard
                leagueId={leagueId}
                seasons={[preview.latestSeason]}
                seasonCount={preview.seasonCount}
              />
            ) : null}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-b from-transparent to-(--background)" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {body}
      <SignInPrompt overlap={Boolean(preview) && !loading && !error} />
    </div>
  );
}
