type RecordLike = { wins: number; losses: number; ties?: number };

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

export function formatPct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 1000) / 10}%`;
}

export function recordGames(record: RecordLike): number {
  return record.wins + record.losses + (record.ties ?? 0);
}
