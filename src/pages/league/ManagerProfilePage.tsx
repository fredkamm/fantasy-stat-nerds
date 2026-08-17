import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { ManagerProfileResponse } from "../../../shared/api/managerProfile";
import { ManagerDraftCard } from "../../components/league/ManagerDraftCard";
import { ManagerHero } from "../../components/league/ManagerHero";
import { ManagerRivalsCard } from "../../components/league/ManagerRivalsCard";
import { ManagerRosterCard } from "../../components/league/ManagerRosterCard";
import { ManagerSeasonsCard } from "../../components/league/ManagerSeasonsCard";
import { ManagerStatRail } from "../../components/league/ManagerStatRail";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import {
  fetchManagerProfile,
  ManagerProfileApiError,
} from "../../lib/api/managerProfile";
import { formatRecord } from "../../lib/format/record";
import { combineRecords } from "../../../shared/domain/stats";

type CardId = "seasons" | "rivals" | "roster" | "draft";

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
  const [openCard, setOpenCard] = useState<CardId | null>("seasons");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const profile = await fetchManagerProfile(leagueId, managerId);
        if (!cancelled) setData(profile);
      } catch (err) {
        if (cancelled) return;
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
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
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

  function toggle(id: CardId) {
    setOpenCard((current) => (current === id ? null : id));
  }

  const railItems = [
    ...(data.career.medianRecord
      ? [
          {
            label: "Overall",
            value: formatRecord(combineRecords(data.career.regularSeason, data.career.medianRecord)),
          },
          { label: "H2H", value: formatRecord(data.career.regularSeason) },
          { label: "Median", value: formatRecord(data.career.medianRecord) },
        ]
      : [{ label: "H2H", value: formatRecord(data.career.regularSeason) }]),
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

      <ManagerStatRail items={railItems} />

      <div className="flex flex-col gap-2">
        <ManagerSeasonsCard
          leagueId={leagueId}
          seasons={data.seasonHistory}
          open={openCard === "seasons"}
          onToggle={() => toggle("seasons")}
        />
        <ManagerRivalsCard
          leagueId={leagueId}
          managerId={data.managerId}
          preview={data.h2hPreview}
          open={openCard === "rivals"}
          onToggle={() => toggle("rivals")}
        />
        <ManagerRosterCard
          currentRoster={data.currentRoster}
          topPlayers={data.topPlayers}
          isCurrent={isCurrent}
          open={openCard === "roster"}
          onToggle={() => toggle("roster")}
        />
        <ManagerDraftCard
          leagueId={leagueId}
          firstRoundDrafts={data.firstRoundDrafts}
          mostRosteredPlayers={data.mostRosteredPlayers}
          open={openCard === "draft"}
          onToggle={() => toggle("draft")}
        />
      </div>
    </div>
  );
}
