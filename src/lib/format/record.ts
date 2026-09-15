import type { RecordLine } from "../../../shared/domain/stats";
import { combineRecords } from "../../../shared/domain/stats";

type RecordLike = { wins: number; losses: number; ties?: number };

function toLine(record: RecordLike): RecordLine {
  return { wins: record.wins, losses: record.losses, ties: record.ties ?? 0 };
}

function formatWl(wins: number, losses: number, ties: number): string {
  if (wins + losses + ties === 0) return "—";
  if (ties > 0) return `${wins}-${losses}-${ties}`;
  return `${wins}-${losses}`;
}

export function formatRecord(record: RecordLike): string;
export function formatRecord(wins: number, losses: number, ties?: number): string;
export function formatRecord(
  winsOrRecord: number | RecordLike,
  losses = 0,
  ties = 0,
): string {
  if (typeof winsOrRecord === "object") {
    return formatWl(winsOrRecord.wins, winsOrRecord.losses, winsOrRecord.ties ?? 0);
  }
  return formatWl(winsOrRecord, losses, ties);
}

/** Overall / H2H / Median when median is on; otherwise H2H only. */
export function formatRecordSplit(
  h2h: RecordLike,
  median: RecordLike | null,
): Array<{ label: string; value: string }> {
  if (!median) return [{ label: "H2H", value: formatRecord(h2h) }];
  return [
    {
      label: "Overall",
      value: formatRecord(combineRecords(toLine(h2h), toLine(median))),
    },
    { label: "H2H", value: formatRecord(h2h) },
    { label: "Median", value: formatRecord(median) },
  ];
}

export function formatPct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 1000) / 10}%`;
}

export function formatSigned(value: number | null, digits = 1): string {
  if (value == null) return "—";
  const formatted = value.toFixed(digits);
  return value > 0 ? `+${formatted}` : formatted;
}

export function recordGames(record: RecordLike): number {
  return record.wins + record.losses + (record.ties ?? 0);
}
