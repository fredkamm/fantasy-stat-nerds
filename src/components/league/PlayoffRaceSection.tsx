import type {
  PlayoffImplicationTeamDto,
  PlayoffImplicationsResponse,
  PlayoffQualificationStatus,
} from "../../../shared/api/playoffImplications";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { ManagerName } from "./ManagerName";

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

function RaceHeading({ description }: { description?: string }) {
  return (
    <div className="space-y-1">
      <h2 className="font-display text-xl font-semibold text-(--text-primary)">
        Playoff race
      </h2>
      {description ? (
        <p className="max-w-prose text-sm text-(--text-secondary)">{description}</p>
      ) : null}
    </div>
  );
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
        <RaceHeading />
        <p className="text-sm text-(--text-secondary)">Calculating implications…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="space-y-3">
        <RaceHeading />
        <EmptyState title="Implications unavailable" description={error} />
      </section>
    );
  }

  if (!data) return null;

  if (data.support === "unsupported") {
    return (
      <section className="space-y-3">
        <RaceHeading />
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
      <RaceHeading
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

      <table className="w-full table-fixed border-collapse text-left text-sm">
        <caption className="sr-only">Playoff race</caption>
        <thead>
          <tr className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            <th className="pb-1 font-semibold" scope="col">
              Pos
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Manager
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Record
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Left
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Status
            </th>
            <th className="pb-1 text-right font-semibold" scope="col">
              Seed
            </th>
          </tr>
        </thead>
        <tbody>
          {data.teams.map((row) => (
            <tr
              key={
                row.manager.rosterSlotId ??
                row.manager.managerId ??
                managerLabel(row.manager)
              }
              className="border-t border-(--border)"
            >
              <td className="py-3 pr-3 text-(--text-secondary)">{row.position ?? "—"}</td>
              <td className="py-3 pr-3 font-medium">
                {row.manager.managerId ? (
                  <ManagerName
                    leagueId={leagueId}
                    managerId={row.manager.managerId}
                    displayName={row.manager.displayName}
                    username={row.manager.username}
                  />
                ) : (
                  managerLabel(row.manager)
                )}
              </td>
              <td className="font-stat py-3 pr-3 font-semibold">
                {formatRecord(row.record.wins, row.record.losses, row.record.ties)}
              </td>
              <td className="py-3 pr-3">{row.gamesRemaining}</td>
              <td className="py-3 pr-3">
                <Badge tone={statusTone(row.status)}>{statusLabel(row.status)}</Badge>
              </td>
              <td className="font-stat py-3 text-right">{seedRange(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {data.teams.some((t) => t.seedRangeTiebreakDependent) ? (
        <p className="text-xs text-(--text-secondary)">
          * Seed range touches a record tie at the cutoff — exact order depends on points
          / commissioner tiebreak, not claimed here.
        </p>
      ) : null}

      {data.whatMattersThisWeek.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            What matters this week
          </h3>
          <ul className="divide-y divide-(--border) rounded-md border border-(--border)">
            {data.whatMattersThisWeek.map((item) => (
              <li
                key={`${item.week}-${item.home.rosterSlotId}-${item.away.rosterSlotId}`}
                className="px-3 py-2.5 text-sm"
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
