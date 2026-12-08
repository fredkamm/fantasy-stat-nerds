import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { PlayoffImplicationsResponse } from "../../../shared/api/playoffImplications";
import type { SeasonDetailResponse } from "../../../shared/api/seasons";
import { PlayoffRaceSection } from "../../components/league/PlayoffRaceSection";
import { SeasonBracketCard } from "../../components/league/season/SeasonBracketCard";
import { SeasonFinishRows } from "../../components/league/season/SeasonFinishRows";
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
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";
import { startPageRequest } from "../../lib/pageLoad";
import { cn } from "../../lib/cn";

type TabId = "race" | "standings" | "bracket" | "highlights";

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
    let cancelled = false;
    async function load() {
      const finish = startPageRequest();
      setLoading(true);
      setError(null);
      try {
        const detail = await fetchSeasonDetail(leagueId, season);
        if (!cancelled) setData(detail);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(
            err instanceof SeasonsApiError ? err.message : "Could not load season.",
          );
        }
      } finally {
        finish();
        if (!cancelled) setLoading(false);
      }
    }
    if (leagueId && season) void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, season]);

  useEffect(() => {
    let cancelled = false;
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
        const result = await fetchPlayoffImplications(leagueId, season);
        if (!cancelled) setImplications(result);
      } catch (err) {
        if (!cancelled) {
          setImplications(null);
          setImplicationsError(
            err instanceof PlayoffImplicationsApiError
              ? err.message
              : "Could not load playoff implications.",
          );
        }
      } finally {
        if (!cancelled) setImplicationsLoading(false);
      }
    }
    if (leagueId && season && data) void loadImplications();
    return () => {
      cancelled = true;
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
  const { overview } = useLeagueOverview();
  const managers = overview?.managers ?? [];
  const liveSeason = data.season.isCurrentSeason && data.season.status === "in_season";
  const showRace = liveSeason && data.summary.regularSeasonGames > 0;
  const showFinishes = !liveSeason && Boolean(data.champion || data.runnerUp);
  const tabs: { id: TabId; label: string }[] = [
    ...(showRace ? [{ id: "race" as const, label: "Race" }] : []),
    { id: "standings", label: "Standings" },
    ...(data.bracket.available ? [{ id: "bracket" as const, label: "Bracket" }] : []),
    ...(data.notables.length > 0
      ? [{ id: "highlights" as const, label: "Highlights" }]
      : []),
  ];
  const [tab, setTab] = useState<TabId>(showRace ? "race" : "standings");

  return (
    <div>
      <SeasonHero leagueId={leagueId} season={data.season} />

      {showFinishes ? (
        <SeasonFinishRows
          leagueId={leagueId}
          champion={data.champion}
          runnerUp={data.runnerUp}
          managers={managers}
        />
      ) : null}

      <div className="mt-10">
        <div
          role="tablist"
          aria-label="Season sections"
          className="flex h-10.5 scrollbar-none gap-5.5 overflow-x-auto overflow-y-hidden overscroll-x-contain border-b border-[#1c2633]"
        >
          {tabs.map((item) => {
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.id)}
                className={cn(
                  "-mb-px inline-flex shrink-0 cursor-pointer items-center border-b-2 font-sans text-[15px] font-semibold whitespace-nowrap",
                  selected
                    ? "border-(--accent) text-(--text-primary)"
                    : "border-transparent text-(--text-secondary)",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "race" && showRace ? (
          <PlayoffRaceSection
            leagueId={leagueId}
            data={implications}
            loading={implicationsLoading}
            error={implicationsError}
            managers={managers}
          />
        ) : null}
        {tab === "standings" ? (
          <SeasonStandingsCard
            leagueId={leagueId}
            rows={data.standings}
            playoffField={data.summary.playoffGames > 0}
            isCurrentSeason={data.season.isCurrentSeason}
            managers={managers}
          />
        ) : null}
        {tab === "bracket" && data.bracket.available ? (
          <SeasonBracketCard
            rounds={data.bracket.winnersRounds}
            standings={data.standings}
          />
        ) : null}
        {tab === "highlights" && data.notables.length > 0 ? (
          <SeasonHighlightsCard notables={data.notables} />
        ) : null}
      </div>
    </div>
  );
}
