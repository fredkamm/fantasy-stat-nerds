import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Medal, Trophy } from "lucide-react";
import type { PlayoffImplicationsResponse } from "../../../shared/api/playoffImplications";
import type { ChampionPreview } from "../../../shared/api/overview";
import type { SeasonDetailResponse, SeasonManagerRef } from "../../../shared/api/seasons";
import { FinishHighlight } from "../../components/league/FinishHighlight";
import { PlayoffRaceSection } from "../../components/league/PlayoffRaceSection";
import { SeasonBracketCard } from "../../components/league/season/SeasonBracketCard";
import { SeasonHero } from "../../components/league/season/SeasonHero";
import { SeasonHighlightsCard } from "../../components/league/season/SeasonHighlightsCard";
import { SeasonStandingsCard } from "../../components/league/season/SeasonStandingsCard";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import {
  fetchPlayoffImplications,
  PlayoffImplicationsApiError,
} from "../../lib/api/playoffImplications";
import { fetchSeasonDetail, SeasonsApiError } from "../../lib/api/seasons";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";

type CardId = "standings" | "bracket" | "highlights";

function toFinish(
  season: string | null,
  leagueSeasonId: string,
  manager: SeasonManagerRef | null,
): ChampionPreview | null {
  if (!manager?.managerId) return null;
  return {
    season,
    leagueSeasonId,
    managerId: manager.managerId,
    displayName: manager.displayName,
    username: manager.username,
  };
}

function defaultOpenCard(data: SeasonDetailResponse): CardId {
  return data.standings.length === 0 && data.bracket.available ? "bracket" : "standings";
}

export function SeasonPage() {
  const { leagueId = "", season = "" } = useParams();

  const [data, setData] = useState<SeasonDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [implications, setImplications] = useState<PlayoffImplicationsResponse | null>(
    null,
  );
  const [implicationsError, setImplicationsError] = useState<string | null>(null);
  const [implicationsLoading, setImplicationsLoading] = useState(false);
  const seasonKey = `${leagueId}:${season}`;

  useEffect(() => {
    if (!leagueId || !season) return;
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const detail = await fetchSeasonDetail(leagueId, season, signal);
        if (cancelled || signal.aborted) return;
        setData(detail);
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setData(null);
        setError(err instanceof SeasonsApiError ? err.message : "Could not load season.");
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
  }, [leagueId, season]);

  useEffect(() => {
    if (!leagueId || !season || !data) return;
    let cancelled = false;
    const controller = new AbortController();
    const signal = controller.signal;
    async function loadImplications() {
      if (!data?.season.isCurrentSeason || data.summary.regularSeasonGames === 0) {
        setImplications(null);
        setImplicationsError(null);
        setImplicationsLoading(false);
        return;
      }
      setImplicationsLoading(true);
      setImplicationsError(null);
      try {
        const result = await fetchPlayoffImplications(leagueId, season, signal);
        if (cancelled || signal.aborted) return;
        setImplications(result);
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setImplications(null);
        setImplicationsError(
          err instanceof PlayoffImplicationsApiError
            ? err.message
            : "Could not load playoff implications.",
        );
      } finally {
        if (!cancelled && !signal.aborted) setImplicationsLoading(false);
      }
    }
    void loadImplications();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [leagueId, season, data]);

  if (loading) return <LoadingState label="Loading season" />;
  if (error) return <ErrorState title="Season unavailable" message={error} />;
  if (!data) return null;

  return (
    <SeasonPageContent
      key={seasonKey}
      leagueId={leagueId}
      data={data}
      implications={implications}
      implicationsError={implicationsError}
      implicationsLoading={implicationsLoading}
    />
  );
}

function SeasonPageContent({
  leagueId,
  data,
  implications,
  implicationsError,
  implicationsLoading,
}: {
  leagueId: string;
  data: SeasonDetailResponse;
  implications: PlayoffImplicationsResponse | null;
  implicationsError: string | null;
  implicationsLoading: boolean;
}) {
  const [openCard, setOpenCard] = useState<CardId | null>(() => defaultOpenCard(data));

  const champion = toFinish(
    data.season.season,
    data.season.leagueSeasonId,
    data.champion,
  );
  const runnerUp = toFinish(
    data.season.season,
    data.season.leagueSeasonId,
    data.runnerUp,
  );
  const showFinishes = Boolean(champion || runnerUp);

  function toggle(id: CardId) {
    setOpenCard((current) => (current === id ? null : id));
  }

  return (
    <div className="space-y-8">
      <SeasonHero leagueId={leagueId} season={data.season} />

      {showFinishes ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {champion ? (
            <FinishHighlight
              label="Champion"
              icon={Trophy}
              iconTone="warning"
              finish={champion}
              leagueId={leagueId}
              empty="No champ on record yet."
              showSeason={false}
            />
          ) : null}
          {runnerUp ? (
            <FinishHighlight
              label="Second place"
              icon={Medal}
              iconTone="neutral"
              finish={runnerUp}
              leagueId={leagueId}
              empty="No second-place finish on record yet."
              showSeason={false}
            />
          ) : null}
        </div>
      ) : null}

      {data.season.isCurrentSeason && data.summary.regularSeasonGames > 0 ? (
        <PlayoffRaceSection
          leagueId={leagueId}
          data={implications}
          loading={implicationsLoading}
          error={implicationsError}
        />
      ) : null}

      <div className="flex flex-col gap-2">
        <SeasonStandingsCard
          leagueId={leagueId}
          rows={data.standings}
          playoffField={data.summary.playoffGames > 0}
          isCurrentSeason={data.season.isCurrentSeason}
          open={openCard === "standings"}
          onToggle={() => toggle("standings")}
        />
        {data.bracket.available ? (
          <SeasonBracketCard
            rounds={data.bracket.winnersRounds}
            open={openCard === "bracket"}
            onToggle={() => toggle("bracket")}
          />
        ) : null}
        {data.notables.length > 0 ? (
          <SeasonHighlightsCard
            notables={data.notables}
            open={openCard === "highlights"}
            onToggle={() => toggle("highlights")}
          />
        ) : null}
      </div>
    </div>
  );
}
