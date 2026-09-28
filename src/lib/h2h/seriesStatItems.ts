import type { H2hPreviewResponse, H2hSeriesResponse } from "../../../shared/api/h2h";
import type { RecordPreview } from "../../../shared/api/overview";
import type { ManagerStatRailItem } from "../../components/league/ManagerStatRail";
import { formatPct, formatRecord, formatSigned, recordGames } from "../format/record";

export function seriesStatItems(data: H2hSeriesResponse): ManagerStatRailItem[] {
  const meetings = data.meetings.filter((meeting) => meeting.stage === "regular");
  const pointDiff = meetings.reduce(
    (sum, meeting) => sum + (meeting.managerAScore - meeting.managerBScore),
    0,
  );
  return statItems({
    regularRecord: data.regularSeason.record,
    regularMeetings: meetings.length,
    pointDiff,
    playoffRecord: data.playoffs.record,
    streak: data.series.currentStreakForA,
  });
}

export function previewStatItems(preview: H2hPreviewResponse): ManagerStatRailItem[] {
  return statItems({
    regularRecord: preview.regularSeason.record,
    regularMeetings: preview.regularSeason.meetings,
    pointDiff: preview.regularPointDifferential,
    playoffRecord: preview.playoffs.record,
    streak: preview.currentStreakForA,
  });
}

function statItems({
  regularRecord,
  regularMeetings,
  pointDiff,
  playoffRecord,
  streak,
}: {
  regularRecord: RecordPreview;
  regularMeetings: number;
  pointDiff: number;
  playoffRecord: RecordPreview;
  streak: string | null;
}): ManagerStatRailItem[] {
  const decided = recordGames(regularRecord);
  const winPct =
    decided > 0 ? (regularRecord.wins + 0.5 * regularRecord.ties) / decided : null;

  return [
    { label: "H2H", value: formatRecord(regularRecord) },
    { label: "Win%", value: formatPct(winPct) },
    {
      label: "Margin",
      value: formatSigned(regularMeetings > 0 ? pointDiff / regularMeetings : null),
    },
    { label: "Points", value: formatSigned(pointDiff) },
    { label: "Playoffs", value: formatRecord(playoffRecord) },
    { label: "Streak", value: streak ?? "—" },
  ];
}
