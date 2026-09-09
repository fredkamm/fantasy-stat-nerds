import type { RivalryScoreDto } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";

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
    <div className="space-y-3 rounded-lg border border-(--border) bg-(--surface) p-3 shadow-soft sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "font-display text-lg font-semibold leading-tight",
              rivalry.qualifies ? "text-(--accent)" : "text-(--text-primary)",
            )}
          >
            {rivalry.label}
          </p>
          <p className="mt-0.5 text-sm text-(--text-secondary)">{status}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            Weighted
          </p>
          <p className="font-display text-2xl font-semibold tabular-nums leading-none text-(--text-primary)">
            {rivalry.weightedScore.toFixed(2)}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2">
        {FACTORS.map((factor) => (
          <div
            key={factor.key}
            className="rounded-md border border-(--border) bg-(--surface-elevated) px-2.5 py-2"
          >
            <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              {factor.label}
            </dt>
            <dd className="font-stat mt-0.5 text-sm font-semibold tabular-nums text-(--text-primary)">
              {rivalry[factor.key].toFixed(2)}
            </dd>
          </div>
        ))}
      </dl>

      {rivalry.reasons.length > 0 ? (
        <ul className="space-y-1.5">
          {rivalry.reasons.map((reason) => (
            <li
              key={reason}
              className="flex gap-2 text-sm leading-snug text-(--text-secondary)"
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
