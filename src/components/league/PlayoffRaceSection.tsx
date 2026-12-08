import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type {
  PlayoffImplicationTeamDto,
  PlayoffImplicationsResponse,
  PlayoffQualificationStatus,
} from "../../../shared/api/playoffImplications";
import { EmptyState } from "../ui/EmptyState";
import { cn } from "../../lib/cn";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerName } from "./ManagerName";
import { StatPair } from "./season/SeasonMarks";
import { managerAvatarUrl, monoState, panelEdge, ringSm } from "./season/seasonChrome";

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

function statusColor(status: PlayoffQualificationStatus): string {
  switch (status) {
    case "clinched":
      return "text-(--accent)";
    case "controls_own_path":
      return "text-[#6fb9b0]";
    case "still_alive":
      return "text-[#93a1b3]";
    case "requires_help":
      return "text-[#c9a046]";
    case "eliminated":
      return "text-[#76879b]";
  }
}

function seedRange(row: PlayoffImplicationTeamDto): { value: string; unit: boolean } {
  if (row.possibleSeedMin == null || row.possibleSeedMax == null) {
    return { value: "—", unit: false };
  }
  const band =
    row.possibleSeedMin === row.possibleSeedMax
      ? String(row.possibleSeedMin)
      : `${row.possibleSeedMin}–${row.possibleSeedMax}`;
  return {
    value: row.seedRangeTiebreakDependent ? `${band}*` : band,
    unit: true,
  };
}

type Props = {
  leagueId: string;
  data: PlayoffImplicationsResponse | null;
  loading: boolean;
  error: string | null;
  managers: readonly DirectoryManagerCard[];
};

export function PlayoffRaceSection({ leagueId, data, loading, error, managers }: Props) {
  if (loading) {
    return (
      <p className="mt-5.5 text-sm text-(--text-secondary)">Calculating implications…</p>
    );
  }

  if (error) {
    return (
      <div className="mt-5.5">
        <EmptyState title="Implications unavailable" description={error} />
      </div>
    );
  }

  if (!data) return null;

  if (data.support === "unsupported") {
    return (
      <div className="mt-5.5">
        <EmptyState
          title="Not available for this league format"
          description={
            data.unsupportedReason ??
            "Playoff implications are disabled when inputs are not defensible."
          }
        />
      </div>
    );
  }

  const description =
    data.playoffSlots != null
      ? `Top ${data.playoffSlots} qualify · record-based · remaining scores not projected`
      : "Record-based qualification · remaining scores not projected";

  return (
    <div>
      <p className="mt-5.5 max-w-[60ch] text-sm text-(--text-secondary)">{description}</p>
      <p className="mt-1 max-w-[60ch] text-sm text-(--text-secondary)">
        {data.tiebreakDisclosure}
      </p>
      {data.support === "partial" ? (
        <p className="mt-1 max-w-[60ch] text-sm text-(--text-secondary)">
          Partial mode: some path-dependent claims may be omitted
          {data.enumerationCapped ? " (scenario enumeration capped)" : ""}
          {!data.scheduleKnown ? " (remaining schedule incomplete)" : ""}.
        </p>
      ) : null}

      <ul className="mt-5">
        {data.teams.map((row, index) => (
          <RaceRow
            key={
              row.manager.rosterSlotId ??
              row.manager.managerId ??
              managerLabel(row.manager)
            }
            leagueId={leagueId}
            row={row}
            managers={managers}
            index={index}
            count={data.teams.length}
          />
        ))}
      </ul>

      {data.teams.some((team) => team.seedRangeTiebreakDependent) ? (
        <p className="mt-4 max-w-[60ch] text-[13px] leading-[1.5] text-[#76879b]">
          * Seed range touches a record tie at the cutoff — exact order depends on points
          / commissioner tiebreak, not claimed here.
        </p>
      ) : null}

      {data.whatMattersThisWeek.length > 0 ? (
        <div className="mt-9">
          <p className="font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] font-medium tracking-[0.12em] text-(--text-secondary) uppercase">
            What matters this week
          </p>
          <ul className="mt-3">
            {data.whatMattersThisWeek.map((item, index) => (
              <li
                key={`${item.week}-${item.home.rosterSlotId}-${item.away.rosterSlotId}`}
                className={cn(
                  "py-3.5",
                  index === 0 ? "border-t border-[#243141]" : "border-t border-[#1c2633]",
                  index === data.whatMattersThisWeek.length - 1 &&
                    "border-b border-[#1c2633]",
                )}
              >
                <p className="font-display text-[15px] font-semibold tracking-[-0.02em]">
                  {managerLabel(item.home)} vs {managerLabel(item.away)}
                </p>
                <p className="mt-0.75 text-sm text-(--text-secondary)">
                  {item.explanation}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function RaceRow({
  leagueId,
  row,
  managers,
  index,
  count,
}: {
  leagueId: string;
  row: PlayoffImplicationTeamDto;
  managers: readonly DirectoryManagerCard[];
  index: number;
  count: number;
}) {
  const seed = seedRange(row);

  return (
    <li
      className={cn(
        "grid grid-cols-[20px_32px_minmax(0,1fr)] items-start gap-x-3 sm:grid-cols-[20px_32px_minmax(0,1fr)_56px_150px_76px_56px] sm:items-center",
        panelEdge(index, count),
      )}
    >
      <span className="font-display mt-1.5 text-right text-[15px] leading-none font-bold tracking-[-0.02em] text-[#76879b] sm:mt-0">
        {row.position ?? "—"}
      </span>
      <ManagerAvatar
        size="xs"
        url={managerAvatarUrl(managers, row.manager)}
        displayName={row.manager.displayName}
        username={row.manager.username}
        className={cn(ringSm, "mt-0.5 sm:mt-0")}
      />
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 sm:contents">
        <span className="font-display min-w-0 truncate text-[17px] font-semibold tracking-[-0.02em] text-(--text-primary)">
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
        </span>
        <span className="font-display text-[15px] font-semibold tracking-[-0.02em] text-(--text-primary) sm:text-right">
          {formatRecord(row.record.wins, row.record.losses, row.record.ties)}
        </span>
        <div className="col-span-full mt-[5px] flex flex-wrap items-baseline gap-x-3.5 gap-y-0.5 sm:contents">
          <span className={cn(monoState, statusColor(row.status))}>
            {statusLabel(row.status)}
          </span>
          <span className="sm:whitespace-nowrap">
            <StatPair value={seed.value} unit={seed.unit ? "seed" : undefined} />
          </span>
          <span className="sm:whitespace-nowrap">
            <StatPair value={String(row.gamesRemaining)} unit="left" />
          </span>
        </div>
      </div>
    </li>
  );
}
