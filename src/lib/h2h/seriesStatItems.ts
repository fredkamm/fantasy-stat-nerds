import type { H2hPreviewResponse, H2hSeriesResponse } from "../../../shared/api/h2h";
import type { RecordPreview } from "../../../shared/api/overview";
import { formatPct, formatRecord, formatSigned } from "../format/record";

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

function signedLead(value: number | null): "left" | "right" | null {
  if (value == null || value === 0) return null;
  return value > 0 ? "left" : "right";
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

export function seriesStatItems(data: H2hSeriesResponse): MirroredStatRow[] {
  return mirroredStats({
    h2h: {
      wins: data.overall.winsForA,
      losses: data.overall.winsForB,
      ties: data.overall.ties,
    },
    winPct: data.overall.winPercentageForA,
    pointDiff: data.overall.pointDifferentialForA,
    meetings: data.overall.meetings,
    playoffRecord: data.playoffs.record,
    streak: data.series.currentStreakForA,
  });
}

export function previewStatItems(preview: H2hPreviewResponse): MirroredStatRow[] {
  const { winsForA, winsForB, ties } = preview.overall;
  const games = winsForA + winsForB + ties;
  return mirroredStats({
    h2h: { wins: winsForA, losses: winsForB, ties },
    winPct: games > 0 ? (winsForA + 0.5 * ties) / games : null,
    pointDiff: preview.overall.pointDifferentialForA,
    meetings: preview.meetingCount,
    playoffRecord: preview.playoffs.record,
    streak: preview.currentStreakForA,
  });
}

function mirroredStats({
  h2h,
  winPct,
  pointDiff,
  meetings,
  playoffRecord,
  streak,
}: {
  h2h: RecordLike;
  winPct: number | null;
  pointDiff: number;
  meetings: number;
  playoffRecord: RecordPreview;
  streak: string | null;
}): MirroredStatRow[] {
  const margin = meetings > 0 ? pointDiff / meetings : null;
  const pctLead =
    winPct == null || winPct === 0.5 ? null : winPct > 0.5 ? "left" : "right";

  return [
    {
      label: "H2H",
      left: formatRecord(h2h),
      right: formatRecord(invertRecord(h2h)),
      lead: recordLead(h2h),
    },
    {
      label: "Win%",
      left: formatPct(winPct),
      right: formatPct(winPct == null ? null : 1 - winPct),
      lead: pctLead,
    },
    {
      label: "Margin",
      left: formatSigned(margin),
      right: formatSigned(margin == null ? null : -margin),
      lead: signedLead(margin),
    },
    {
      label: "Points",
      left: formatSigned(pointDiff),
      right: formatSigned(-pointDiff),
      lead: signedLead(pointDiff),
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
