import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import type { ManagerProfileResponse } from "../../../shared/api/managerProfile";
import { ManagerCareerStats } from "../../components/league/ManagerCareerStats";
import { ManagerDraftCard } from "../../components/league/ManagerDraftCard";
import { ManagerHero } from "../../components/league/ManagerHero";
import { ManagerRivalsCard } from "../../components/league/ManagerRivalsCard";
import { ManagerRosterCard } from "../../components/league/ManagerRosterCard";
import { ManagerSeasonsCard } from "../../components/league/ManagerSeasonsCard";
import { ChipToggleGroup } from "../../components/ui/ChipToggleGroup";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import {
  fetchManagerProfile,
  ManagerProfileApiError,
} from "../../lib/api/managerProfile";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { formatRecord, formatRecordSplit } from "../../lib/format/record";

type SectionId = "seasons" | "rivals" | "roster" | "draft";

const SECTION_OPTIONS: Array<{ value: SectionId; label: string }> = [
  { value: "seasons", label: "Seasons" },
  { value: "rivals", label: "Rivals" },
  { value: "roster", label: "Roster" },
  { value: "draft", label: "Draft" },
];

export function ManagerProfilePage() {
  const { leagueId = "", managerId = "" } = useParams();

  if (!leagueId || !managerId) {
    return (
      <ErrorState
        title="Missing manager"
        message="League id and manager id are required for this profile."
      />
    );
  }

  return <ManagerProfileLoaded leagueId={leagueId} managerId={managerId} />;
}

function ManagerProfileLoaded({
  leagueId,
  managerId,
}: {
  leagueId: string;
  managerId: string;
}) {
  const [data, setData] = useState<ManagerProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("tab");
  const [section, setSection] = useState<SectionId>(
    requested === "rivals" || requested === "roster" || requested === "draft"
      ? requested
      : "seasons",
  );

  useEffect(() => {
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const profile = await fetchManagerProfile(leagueId, managerId, signal);
        if (cancelled || signal.aborted) return;
        setData(profile);
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        if (err instanceof ManagerProfileApiError) {
          setError(
            err.code === "not_found"
              ? "That manager was not found in this league history."
              : err.message,
          );
        } else {
          setError("Could not load manager profile.");
        }
        setData(null);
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
  }, [leagueId, managerId, reloadKey]);

  if (loading) {
    return <LoadingState label="Loading manager profile" />;
  }

  if (error) {
    return (
      <ErrorState
        title="Manager profile failed"
        message={error}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );
  }

  if (!data) return null;

  const isCurrent = data.membershipStatus === "current";

  const railItems = [
    ...formatRecordSplit(data.career.regularSeason, data.career.medianRecord),
    { label: "Playoffs", value: formatRecord(data.career.playoff) },
    { label: "Missed PO", value: data.career.missedPlayoffs },
    { label: "Points", value: data.career.pointsFor.toFixed(1) },
  ];

  return (
    <div className="space-y-8">
      <ManagerHero
        displayName={data.displayName}
        username={data.username}
        teamName={data.teamName}
        managerId={data.managerId}
        avatarUrl={data.avatarUrl}
        membershipStatus={data.membershipStatus}
        awards={data.awards ?? []}
        seasonsParticipated={data.seasonsParticipated}
      />

      <WarningList warnings={data.warnings} />

      <div className="space-y-3">
        <ManagerCareerStats items={railItems} />

        <ChipToggleGroup
          label="Manager sections"
          variant="chips"
          edgeFade
          value={section}
          onChange={setSection}
          options={SECTION_OPTIONS}
        />

        {section === "seasons" ? (
          <ManagerSeasonsCard leagueId={leagueId} seasons={data.seasonHistory} />
        ) : null}
        {section === "rivals" ? (
          <ManagerRivalsCard
            leagueId={leagueId}
            managerId={data.managerId}
            preview={data.h2hPreview}
          />
        ) : null}
        {section === "roster" ? (
          <ManagerRosterCard currentRoster={data.currentRoster} isCurrent={isCurrent} />
        ) : null}
        {section === "draft" ? (
          <ManagerDraftCard
            leagueId={leagueId}
            firstRoundDrafts={data.firstRoundDrafts}
            mostRosteredPlayers={data.mostRosteredPlayers}
          />
        ) : null}
      </div>
    </div>
  );
}
