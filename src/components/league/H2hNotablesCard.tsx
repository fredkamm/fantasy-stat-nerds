import type { H2hMeetingDto, H2hSeriesResponse } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { meetingKey } from "../../lib/h2h/meetingFormat";
import { EmptyState } from "../ui/EmptyState";
import { MeetingBadges } from "./H2hMeetingsCard";

type NotableTile = {
  label: string;
  meeting: H2hMeetingDto;
  stat: string;
  tone: "accent" | "success" | "danger" | "warning";
};

export function H2hNotablesCard({
  data,
  nameA,
  nameB,
}: {
  data: H2hSeriesResponse;
  nameA: string;
  nameB: string;
}) {
  const tiles: NotableTile[] = [];

  if (data.series.closestGame) {
    tiles.push({
      label: "Closest",
      meeting: data.series.closestGame,
      stat: `Margin ${data.series.closestGame.margin.toFixed(1)}`,
      tone: "warning",
    });
  }
  if (data.series.highestCombined) {
    tiles.push({
      label: "Highest combined",
      meeting: data.series.highestCombined,
      stat: `${data.series.highestCombined.combined.toFixed(1)} pts`,
      tone: "accent",
    });
  }
  if (data.series.biggestWinForA) {
    tiles.push({
      label: `${nameA} blowout`,
      meeting: data.series.biggestWinForA,
      stat: `Won by ${data.series.biggestWinForA.margin.toFixed(1)}`,
      tone: "success",
    });
  }
  if (data.series.biggestWinForB) {
    tiles.push({
      label: `${nameB} blowout`,
      meeting: data.series.biggestWinForB,
      stat: `Won by ${data.series.biggestWinForB.margin.toFixed(1)}`,
      tone: "danger",
    });
  }

  if (tiles.length === 0) {
    return (
      <EmptyState
        title="No notable games"
        description="Need scored meetings before closest and blowout games show up."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {tiles.map((tile) => (
        <li key={`${tile.label}-${meetingKey(tile.meeting)}`}>
          <NotableScoreboardTile tile={tile} nameA={nameA} nameB={nameB} />
        </li>
      ))}
    </ul>
  );
}

function NotableScoreboardTile({
  tile,
  nameA,
  nameB,
}: {
  tile: NotableTile;
  nameA: string;
  nameB: string;
}) {
  const { meeting, label, stat, tone } = tile;
  const aWon = meeting.outcomeForA === "win";
  const bWon = meeting.outcomeForA === "loss";

  return (
    <article className="shadow-soft space-y-2 rounded-lg border border-(--border) bg-(--surface) px-3 py-2.5 sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
          {label}
        </p>
        <MeetingBadges meeting={meeting} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <p className="min-w-0 text-sm font-semibold wrap-break-word text-(--text-primary)">
          {nameA}
        </p>
        <p className="font-display flex items-baseline gap-1.5 text-lg leading-none font-semibold tabular-nums">
          <span className={aWon ? "text-(--success)" : "text-(--text-primary)"}>
            {meeting.managerAScore.toFixed(1)}
          </span>
          <span className="text-(--text-secondary)" aria-hidden>
            –
          </span>
          <span className={bWon ? "text-(--success)" : "text-(--text-primary)"}>
            {meeting.managerBScore.toFixed(1)}
          </span>
        </p>
        <p className="min-w-0 text-right text-sm font-semibold wrap-break-word text-(--text-primary)">
          {nameB}
        </p>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <p className="font-stat text-xs text-(--text-secondary)">
          {meeting.season ?? "?"} · W{meeting.week}
        </p>
        <p
          className={cn(
            "font-stat shrink-0 text-sm font-semibold",
            tone === "success" && "text-(--success)",
            tone === "danger" && "text-(--danger)",
            tone === "warning" && "text-(--warning)",
            tone === "accent" && "text-(--accent)",
          )}
        >
          {stat}
        </p>
      </div>
    </article>
  );
}
