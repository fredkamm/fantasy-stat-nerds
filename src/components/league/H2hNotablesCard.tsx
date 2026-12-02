import type { H2hMeetingDto, H2hSeriesResponse } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { meetingKey } from "../../lib/h2h/meetingFormat";
import { EmptyState } from "../ui/EmptyState";
import { MeetingBadges, MeetingScore } from "./H2hMeetingsCard";

type NotableTone = "accent" | "gold" | "muted";

type NotableTile = {
  label: string;
  meeting: H2hMeetingDto;
  stat: string;
  tone: NotableTone;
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
      tone: "gold",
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
      tone: "accent",
    });
  }
  if (data.series.biggestWinForB) {
    tiles.push({
      label: `${nameB} blowout`,
      meeting: data.series.biggestWinForB,
      stat: `Won by ${data.series.biggestWinForB.margin.toFixed(1)}`,
      tone: "muted",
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
    <ul className="mt-2 pb-2">
      {tiles.map((tile, index) => (
        <li
          key={`${tile.label}-${meetingKey(tile.meeting)}`}
          className={cn(
            "py-5",
            index === 0 ? "border-t border-(--border)" : "border-t border-[#1c2633]",
          )}
        >
          <NotableRow tile={tile} nameA={nameA} nameB={nameB} />
        </li>
      ))}
    </ul>
  );
}

function NotableRow({
  tile,
  nameA,
  nameB,
}: {
  tile: NotableTile;
  nameA: string;
  nameB: string;
}) {
  const { meeting, label, stat, tone } = tile;

  return (
    <article>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="font-['JetBrains_Mono',ui-monospace,monospace] text-[10.5px] font-semibold tracking-[0.14em] text-[#76879b] uppercase">
          {label}
        </p>
        <MeetingBadges meeting={meeting} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-baseline gap-2.5">
        <p className="font-display min-w-0 truncate text-sm font-semibold tracking-[-0.02em] text-(--text-primary) min-[900px]:text-base">
          {nameA}
        </p>
        <MeetingScore meeting={meeting} />
        <p className="font-display min-w-0 truncate text-right text-sm font-semibold tracking-[-0.02em] text-(--text-primary) min-[900px]:text-base">
          {nameB}
        </p>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="font-['JetBrains_Mono',ui-monospace,monospace] text-[10.5px] tracking-[0.06em] whitespace-nowrap text-[#76879b]">
          {meeting.season ?? "?"} · W{meeting.week}
        </p>
        <p
          className={cn(
            "shrink-0 font-['JetBrains_Mono',ui-monospace,monospace] text-[13px] tracking-[0.02em]",
            tone === "accent" && "font-bold text-(--accent)",
            tone === "gold" && "font-bold text-[#f2c14e]",
            tone === "muted" && "font-semibold text-(--text-secondary)",
          )}
        >
          {stat}
        </p>
      </div>
    </article>
  );
}
