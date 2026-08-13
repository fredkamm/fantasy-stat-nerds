import { Link } from "react-router";
import type {
  PlayoffImplicationTeamDto,
  PlayoffImplicationsResponse,
  PlayoffQualificationStatus,
} from "../../../shared/api/playoffImplications";
import type { SeasonManagerRef } from "../../../shared/api/seasons";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { SectionHeader } from "../ui/SectionHeader";
import { managerLabel as formatManagerLabel } from "../../lib/format/managerLabel";

function managerLabel(ref: SeasonManagerRef | null | undefined): string {
  return formatManagerLabel(ref, "—");
}

function formatRecord(wins: number, losses: number, ties: number): string {
  if (ties > 0) return `${wins}-${losses}-${ties}`;
  return `${wins}-${losses}`;
}

function statusLabel(status: PlayoffQualificationStatus): string {
  switch (status) {
    case "clinched":
      return "Clinched";
    case "eliminated":
      return "Eliminated";
    case "controls_own_path":
      return "Controls own path";
    case "requires_help":
      return "Requires help";
    case "still_alive":
      return "Still alive";
  }
}

function statusTone(
  status: PlayoffQualificationStatus,
): "accent" | "neutral" | "danger" | "warning" {
  switch (status) {
    case "clinched":
      return "accent";
    case "eliminated":
      return "danger";
    case "controls_own_path":
      return "accent";
    case "requires_help":
      return "warning";
    default:
      return "neutral";
  }
}

function seedRange(row: PlayoffImplicationTeamDto): string {
  if (row.possibleSeedMin == null || row.possibleSeedMax == null) return "—";
  if (row.possibleSeedMin === row.possibleSeedMax) {
    return row.seedRangeTiebreakDependent
      ? `${row.possibleSeedMin}*`
      : String(row.possibleSeedMin);
  }
  const band = `${row.possibleSeedMin}–${row.possibleSeedMax}`;
  return row.seedRangeTiebreakDependent ? `${band}*` : band;
}

type Props = {
  leagueId: string;
  data: PlayoffImplicationsResponse | null;
  loading: boolean;
  error: string | null;
};

export function PlayoffRaceSection({ leagueId, data, loading, error }: Props) {
  if (loading) {
    return (
      <section className="space-y-3">
        <SectionHeader
          title="Playoff race"
          description="Current-season qualification implications."
        />
        <p className="text-sm text-(--text-secondary)">Calculating implications…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="space-y-3">
        <SectionHeader
          title="Playoff race"
          description="Current-season qualification implications."
        />
        <EmptyState title="Implications unavailable" description={error} />
      </section>
    );
  }

  if (!data) return null;

  if (data.support === "unsupported") {
    return (
      <section className="space-y-3">
        <SectionHeader
          title="Playoff race"
          description="Current-season qualification implications."
        />
        <EmptyState
          title="Not available for this league format"
          description={
            data.unsupportedReason ??
            "Playoff implications are disabled when inputs are not defensible."
          }
        />
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <SectionHeader
        title="Playoff race"
        description={
          data.playoffSlots != null
            ? `Top ${data.playoffSlots} qualify · record-based · remaining scores not projected`
            : "Record-based qualification · remaining scores not projected"
        }
      />

      <p className="text-sm text-(--text-secondary)">{data.tiebreakDisclosure}</p>

      {data.support === "partial" ? (
        <p className="text-sm text-(--text-secondary)">
          Partial mode: some path-dependent claims may be omitted
          {data.enumerationCapped ? " (scenario enumeration capped)" : ""}
          {!data.scheduleKnown ? " (remaining schedule incomplete)" : ""}.
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-(--border)">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-(--border) text-(--text-secondary)">
            <tr>
              <th className="px-3 py-2">Pos</th>
              <th className="px-3 py-2">Manager</th>
              <th className="px-3 py-2">Record</th>
              <th className="px-3 py-2">Left</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Seed range</th>
            </tr>
          </thead>
          <tbody>
            {data.teams.map((row) => (
              <tr
                key={row.manager.rosterSlotId ?? row.manager.managerId ?? managerLabel(row.manager)}
                className="border-b border-(--border)"
              >
                <td className="px-3 py-2 text-(--text-secondary)">{row.position ?? "—"}</td>
                <td className="px-3 py-2 font-medium">
                  {row.manager.managerId ? (
                    <Link
                      to={`/leagues/${leagueId}/managers/${row.manager.managerId}`}
                      className="text-(--accent)"
                    >
                      {managerLabel(row.manager)}
                    </Link>
                  ) : (
                    managerLabel(row.manager)
                  )}
                </td>
                <td className="px-3 py-2">
                  {formatRecord(row.record.wins, row.record.losses, row.record.ties)}
                </td>
                <td className="px-3 py-2">{row.gamesRemaining}</td>
                <td className="px-3 py-2">
                  <Badge tone={statusTone(row.status)}>{statusLabel(row.status)}</Badge>
                </td>
                <td className="px-3 py-2">{seedRange(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.teams.some((t) => t.seedRangeTiebreakDependent) ? (
        <p className="text-xs text-(--text-secondary)">
          * Seed range touches a record tie at the cutoff — exact order depends on
          points / commissioner tiebreak, not claimed here.
        </p>
      ) : null}

      {data.whatMattersThisWeek.length > 0 ? (
        <div className="space-y-2">
          <h4 className="font-semibold">What matters this week</h4>
          <ul className="space-y-2">
            {data.whatMattersThisWeek.map((item) => (
              <li
                key={`${item.week}-${item.home.rosterSlotId}-${item.away.rosterSlotId}`}
                className="rounded-md border border-(--border) bg-(--surface) px-3 py-2 text-sm"
              >
                <p className="font-medium">
                  {managerLabel(item.home)} vs {managerLabel(item.away)}
                </p>
                <p className="text-(--text-secondary)">{item.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
