import type { RivalryScoreDto } from "../../../shared/api/h2h";

const FACTORS: Array<{
  key: keyof Pick<
    RivalryScoreDto,
    | "competitiveness"
    | "volume"
    | "playoffPresence"
    | "playoffCompetitiveness"
    | "stakes"
    | "scoreCompetitiveness"
  >;
  label: string;
}> = [
  { key: "competitiveness", label: "Compete" },
  { key: "volume", label: "Volume" },
  { key: "playoffPresence", label: "Playoffs" },
  { key: "playoffCompetitiveness", label: "PO Compete" },
  { key: "stakes", label: "Stakes" },
  { key: "scoreCompetitiveness", label: "Scoring" },
];

export function H2hRivalryScoreCard({ rivalry }: { rivalry: RivalryScoreDto }) {
  const status = rivalry.qualifies
    ? `Qualifies · min ${rivalry.minMeetings} meetings`
    : `Does not qualify · min ${rivalry.minMeetings} meetings`;

  return (
    <div className="pt-2 pb-4">
      <div className="flex items-start justify-between gap-4 border-b border-(--border) pb-5">
        <div className="min-w-0">
          <h3 className="font-display text-[26px] leading-[1.1] font-bold tracking-[-0.03em] text-(--accent) min-[900px]:text-[30px]">
            {rivalry.label}
          </h3>
          <p className="mt-1.5 text-[13px] text-(--text-secondary)">{status}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-['JetBrains_Mono',ui-monospace,monospace] text-[10.5px] tracking-[0.14em] text-[#76879b] uppercase">
            Weighted
          </p>
          <p className="font-display mt-1 text-[36px] leading-none font-bold tracking-[-0.04em] text-(--text-primary) tabular-nums min-[900px]:text-[44px]">
            {rivalry.weightedScore.toFixed(2)}
          </p>
        </div>
      </div>

      <dl className="mt-2">
        {FACTORS.map((factor) => {
          const value = rivalry[factor.key];
          const width = Math.min(100, Math.max(0, value * 100));
          return (
            <div
              key={factor.key}
              className="grid grid-cols-[6.6rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-[#1c2633] py-3"
            >
              <dt className="font-['JetBrains_Mono',ui-monospace,monospace] text-[10.5px] tracking-widest text-[#76879b] uppercase">
                {factor.label}
              </dt>
              <div className="h-1 overflow-hidden rounded-[3px] bg-[#1a2430]" aria-hidden>
                <div
                  className="h-full rounded-[3px] bg-(--accent)"
                  style={{ width: `${width}%` }}
                />
              </div>
              <dd className="font-display text-base font-bold tracking-[-0.02em] text-(--text-primary) tabular-nums">
                {value.toFixed(2)}
              </dd>
            </div>
          );
        })}
      </dl>

      {rivalry.reasons.length > 0 ? (
        <ul className="mt-4.5">
          {rivalry.reasons.map((reason) => (
            <li
              key={reason}
              className="flex gap-2.5 py-2 text-sm leading-[1.45] text-(--text-secondary)"
            >
              <span className="shrink-0 text-(--border)" aria-hidden>
                |
              </span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
