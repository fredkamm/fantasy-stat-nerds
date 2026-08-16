import type { H2hSeriesResponse } from "../../../shared/api/h2h";

export function H2hRivalryScoreCard({ rivalry }: { rivalry: H2hSeriesResponse["rivalry"] }) {
  return (
    <div className="space-y-3 pt-4">
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            Weighted score
          </dt>
          <dd className="font-mono text-lg font-semibold tabular-nums text-(--text-primary)">
            {rivalry.weightedScore.toFixed(2)}
          </dd>
        </div>
        <div>
          <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            Min meetings
          </dt>
          <dd className="font-mono text-lg font-semibold tabular-nums text-(--text-primary)">
            {rivalry.minMeetings}
          </dd>
        </div>
      </dl>
      <ul className="list-disc space-y-1 pl-5 text-sm text-(--text-secondary)">
        {rivalry.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}
