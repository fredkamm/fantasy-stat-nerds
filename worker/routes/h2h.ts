import type {
  H2hBoardSort,
  H2hPreviewResponse,
  H2hSeriesResponse,
} from "../../shared/api/h2h";
import { buildH2hBoard, buildH2hSeries, H2hManagerMissingError } from "../league/h2h";
import { cachedSleeperJson, parseSleeperId, uncachedSleeperJson } from "./leagueHandler";
import { invalidInput, json } from "./jsonResponse";

const BOARD_SORTS = new Set<H2hBoardSort>([
  "strongest_rivalry",
  "closest_record",
  "most_meetings",
  "most_playoff_meetings",
  "largest_advantage",
]);

function missingManager(error: unknown): Response | undefined {
  if (!(error instanceof H2hManagerMissingError)) return undefined;
  return json({ error: "not_found", message: error.message }, 404);
}

function maxScore(
  meetings: H2hSeriesResponse["meetings"],
  side: "a" | "b",
): number | null {
  if (meetings.length === 0) return null;
  let best = -Infinity;
  for (const meeting of meetings) {
    const score = side === "a" ? meeting.managerAScore : meeting.managerBScore;
    if (score > best) best = score;
  }
  return best;
}

function toH2hPreview(series: H2hSeriesResponse): H2hPreviewResponse {
  const regular = series.meetings.filter((meeting) => meeting.stage === "regular");
  const regularPointDifferential = regular.reduce(
    (sum, meeting) => sum + (meeting.managerAScore - meeting.managerBScore),
    0,
  );
  return {
    managerA: series.managerA,
    managerB: series.managerB,
    overall: {
      winsForA: series.overall.winsForA,
      winsForB: series.overall.winsForB,
      ties: series.overall.ties,
      pointsForA: series.overall.pointsForA,
      pointsForB: series.overall.pointsForB,
      highScoreA: maxScore(series.meetings, "a"),
      highScoreB: maxScore(series.meetings, "b"),
    },
    rivalry: series.rivalry,
    regularSeason: series.regularSeason,
    playoffs: { record: series.playoffs.record },
    currentStreakForA: series.series.currentStreakForA,
    regularPointDifferential,
    latestMeeting: series.meetings.at(-1) ?? null,
    meetingCount: series.meetings.length,
  };
}

export async function handleH2hPreview(
  request: Request,
  leagueIdRaw: string,
  searchParams: URLSearchParams,
): Promise<Response> {
  const leagueId = parseSleeperId(leagueIdRaw);
  const managerA = parseSleeperId(searchParams.get("managerA") ?? "");
  const managerB = parseSleeperId(searchParams.get("managerB") ?? "");

  if (!leagueId) return invalidInput("A valid Sleeper league id is required.");
  if (!managerA || !managerB) {
    return invalidInput(
      "Query params managerA and managerB must be valid Sleeper user ids.",
    );
  }

  return cachedSleeperJson(
    request,
    async (client) =>
      toH2hPreview(await buildH2hSeries(client, leagueId, managerA, managerB)),
    missingManager,
  );
}

export async function handleH2hSeries(
  leagueIdRaw: string,
  searchParams: URLSearchParams,
): Promise<Response> {
  const leagueId = parseSleeperId(leagueIdRaw);
  const managerA = parseSleeperId(searchParams.get("managerA") ?? "");
  const managerB = parseSleeperId(searchParams.get("managerB") ?? "");

  if (!leagueId) return invalidInput("A valid Sleeper league id is required.");
  if (!managerA || !managerB) {
    return invalidInput(
      "Query params managerA and managerB must be valid Sleeper user ids.",
    );
  }

  return uncachedSleeperJson(
    (client) => buildH2hSeries(client, leagueId, managerA, managerB),
    missingManager,
  );
}

export async function handleH2hBoard(
  request: Request,
  leagueIdRaw: string,
  searchParams: URLSearchParams,
): Promise<Response> {
  const leagueId = parseSleeperId(leagueIdRaw);
  const managerId = parseSleeperId(searchParams.get("managerId") ?? "");
  const sortRaw = (searchParams.get("sort") ?? "strongest_rivalry").trim();
  const sort = BOARD_SORTS.has(sortRaw as H2hBoardSort)
    ? (sortRaw as H2hBoardSort)
    : "strongest_rivalry";

  if (!leagueId) return invalidInput("A valid Sleeper league id is required.");
  if (!managerId) {
    return invalidInput("Query param managerId must be a valid Sleeper user id.");
  }

  return cachedSleeperJson(
    request,
    (client) => buildH2hBoard(client, leagueId, managerId, sort),
    missingManager,
  );
}
