import type {
  H2hMeetingDto,
  H2hPreviewResponse,
  H2hSeriesResponse,
} from "../../../shared/api/h2h";
import type { RecordPreview } from "../../../shared/api/overview";
import { formatPct, formatRecord } from "../format/record";

export type MirroredStatRow = {
  label: string;
  left: string;
  right: string;
  lead: "left" | "right" | null;
};

type RecordLike = { wins: number; losses: number; ties?: number };

function invertRecord(record: RecordLike): RecordLike {
  return { wins: record.losses, losses: record.wins, ties: record.ties ?? 0 };
}

function recordLead(record: RecordLike): "left" | "right" | null {
  if (record.wins > record.losses) return "left";
  if (record.losses > record.wins) return "right";
  return null;
}

function invertStreak(streak: string | null): string {
  if (!streak) return "—";
  const letter = streak[0];
  const rest = streak.slice(1);
  if (letter === "W") return `L${rest}`;
  if (letter === "L") return `W${rest}`;
  return streak;
}

function streakLead(streak: string | null): "left" | "right" | null {
  if (!streak) return null;
  if (streak.startsWith("W")) return "left";
  if (streak.startsWith("L")) return "right";
  return null;
}

function higherLead(left: number | null, right: number | null): "left" | "right" | null {
  if (left == null || right == null || left === right) return null;
  return left > right ? "left" : "right";
}

function formatScore(value: number | null): string {
  if (value == null) return "—";
  return value.toFixed(1);
}

function average(points: number, meetings: number): number | null {
  if (meetings <= 0) return null;
  return points / meetings;
}

function maxMeetingScore(meetings: H2hMeetingDto[], side: "a" | "b"): number | null {
  if (meetings.length === 0) return null;
  let best = -Infinity;
  for (const meeting of meetings) {
    const score = side === "a" ? meeting.managerAScore : meeting.managerBScore;
    if (score > best) best = score;
  }
  return best;
}

export function seriesStatItems(data: H2hSeriesResponse): MirroredStatRow[] {
  return mirroredStats({
    winPct: data.overall.winPercentageForA,
    avgA: average(data.overall.pointsForA, data.overall.meetings),
    avgB: average(data.overall.pointsForB, data.overall.meetings),
    highA: maxMeetingScore(data.meetings, "a"),
    highB: maxMeetingScore(data.meetings, "b"),
    playoffRecord: data.playoffs.record,
    streak: data.series.currentStreakForA,
  });
}

export function previewStatItems(preview: H2hPreviewResponse): MirroredStatRow[] {
  const { winsForA, winsForB, ties, pointsForA, pointsForB, highScoreA, highScoreB } =
    preview.overall;
  const games = winsForA + winsForB + ties;
  return mirroredStats({
    winPct: games > 0 ? (winsForA + 0.5 * ties) / games : null,
    avgA: average(pointsForA, preview.meetingCount),
    avgB: average(pointsForB, preview.meetingCount),
    highA: highScoreA,
    highB: highScoreB,
    playoffRecord: preview.playoffs.record,
    streak: preview.currentStreakForA,
  });
}

function mirroredStats({
  winPct,
  avgA,
  avgB,
  highA,
  highB,
  playoffRecord,
  streak,
}: {
  winPct: number | null;
  avgA: number | null;
  avgB: number | null;
  highA: number | null;
  highB: number | null;
  playoffRecord: RecordPreview;
  streak: string | null;
}): MirroredStatRow[] {
  const pctLead =
    winPct == null || winPct === 0.5 ? null : winPct > 0.5 ? "left" : "right";

  return [
    {
      label: "Win%",
      left: formatPct(winPct),
      right: formatPct(winPct == null ? null : 1 - winPct),
      lead: pctLead,
    },
    {
      label: "Avg score",
      left: formatScore(avgA),
      right: formatScore(avgB),
      lead: higherLead(avgA, avgB),
    },
    {
      label: "High score",
      left: formatScore(highA),
      right: formatScore(highB),
      lead: higherLead(highA, highB),
    },
    {
      label: "Playoffs",
      left: formatRecord(playoffRecord),
      right: formatRecord(invertRecord(playoffRecord)),
      lead: recordLead(playoffRecord),
    },
    {
      label: "Streak",
      left: streak ?? "—",
      right: invertStreak(streak),
      lead: streakLead(streak),
    },
  ];
}
