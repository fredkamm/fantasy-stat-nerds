import { useEffect, useState } from "react";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { H2hSeriesResponse } from "../../../shared/api/h2h";
import { fetchH2hSeries, H2hApiError } from "../../lib/api/h2h";
import { startPageRequest } from "../../lib/pageLoad";
import { managerLabel } from "../../lib/format/managerLabel";
import { cn } from "../../lib/cn";
import { seriesStatItems, type MirroredStatRow } from "../../lib/h2h/seriesStatItems";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import type { SelectOption } from "../ui/Select";
import { H2hMeetingsCard } from "./H2hMeetingsCard";
import { H2hNotablesCard } from "./H2hNotablesCard";
import { H2hRivalryScoreCard } from "./H2hRivalryScoreCard";
import { H2hUnderlineNav } from "./H2hUnderlineNav";
import { H2hVersusHero } from "./H2hVersusHero";

type SectionId = "meetings" | "notables" | "score";

const SECTION_OPTIONS: Array<{ value: SectionId; label: string }> = [
  { value: "meetings", label: "Meetings" },
  { value: "notables", label: "Notables" },
  { value: "score", label: "Rivalry score" },
];

export function H2hSeriesPanel({
  leagueId,
  managerA,
  managerB,
  cards,
  selectOptions,
  onChangeA,
  onChangeB,
  onSwap,
}: {
  leagueId: string;
  managerA: string;
  managerB: string;
  cards: Map<string, DirectoryManagerCard>;
  selectOptions: SelectOption[];
  onChangeA: (value: string) => void;
  onChangeB: (value: string) => void;
  onSwap: () => void;
}) {
  const [data, setData] = useState<H2hSeriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<SectionId>("meetings");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const finish = startPageRequest();
      setLoading(true);
      setError(null);
      setData(null);
      setSection("meetings");
      try {
        const series = await fetchH2hSeries(leagueId, managerA, managerB);
        if (!cancelled) setData(series);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof H2hApiError ? err.message : "Could not load series.");
        }
      } finally {
        finish();
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, managerA, managerB]);

  const nameA = data ? managerLabel(data.managerA) : "";
  const nameB = data ? managerLabel(data.managerB) : "";

  return (
    <section>
      <H2hVersusHero
        managerA={versusSideFromCard(managerA, cards)}
        managerB={versusSideFromCard(managerB, cards)}
        managerAId={managerA}
        managerBId={managerB}
        options={selectOptions}
        onChangeA={onChangeA}
        onChangeB={onChangeB}
        onSwap={onSwap}
        winsForA={data?.overall.winsForA}
        winsForB={data?.overall.winsForB}
        ties={data?.overall.ties}
        rivalry={data?.rivalry ?? null}
      />

      {loading ? <LoadingState label="Loading series" /> : null}
      {error ? <ErrorState title="Series failed" message={error} /> : null}

      {data && !loading ? (
        <>
          <SeriesStatStrip items={seriesStatItems(data)} />

          <H2hUnderlineNav
            label="Matchup sections"
            value={section}
            onChange={setSection}
            gap="sections"
            items={SECTION_OPTIONS.map((option) => ({
              id: option.value,
              label: option.label,
            }))}
          />

          {section === "meetings" ? (
            <H2hMeetingsCard
              key={`${data.managerA.managerId}-${data.managerB.managerId}`}
              meetings={data.meetings}
            />
          ) : null}
          {section === "notables" ? (
            <H2hNotablesCard data={data} nameA={nameA} nameB={nameB} />
          ) : null}
          {section === "score" ? <H2hRivalryScoreCard rivalry={data.rivalry} /> : null}
        </>
      ) : null}
    </section>
  );
}

export function SeriesStatStrip({ items }: { items: MirroredStatRow[] }) {
  return (
    <div role="region" aria-label="Series" className="mt-5 mb-1">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={cn(
            "grid grid-cols-[1fr_minmax(4.8rem,max-content)_1fr] items-baseline gap-3 py-2 min-[900px]:gap-6 min-[900px]:py-2.25",
            index === 0 ? "border-t border-(--border)" : "border-t border-[#1c2633]",
          )}
        >
          <span className={statValueClass(item.lead === "left", "left")}>
            {item.left}
          </span>
          <span className="text-center font-['JetBrains_Mono',ui-monospace,monospace] text-[10.5px] tracking-[0.14em] whitespace-nowrap text-[#76879b] uppercase">
            {item.label}
          </span>
          <span className={statValueClass(item.lead === "right", "right")}>
            {item.right}
          </span>
        </div>
      ))}
    </div>
  );
}

function statValueClass(lead: boolean, side: "left" | "right"): string {
  return cn(
    "font-display text-[20px] leading-none tracking-[-0.02em] min-[900px]:text-[22px]",
    side === "left" ? "text-left" : "text-right",
    lead ? "font-bold text-(--accent)" : "font-semibold text-(--text-secondary)",
  );
}
