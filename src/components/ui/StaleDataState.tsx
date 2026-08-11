import { Clock3 } from "lucide-react";

type StaleDataStateProps = {
  message?: string;
};

export function StaleDataState({
  message = "Showing the last successful snapshot. Fresh data may arrive shortly.",
}: StaleDataStateProps) {
  return (
    <div
      className="flex items-start gap-3 rounded-md border border-(--warning) bg-(--warning-soft) px-4 py-3"
      role="status"
    >
      <Clock3 className="mt-0.5 size-4 shrink-0 text-(--warning)" aria-hidden />
      <div>
        <p className="text-sm font-medium text-(--warning)">Possibly stale data</p>
        <p className="text-sm text-(--text-primary)">{message}</p>
      </div>
    </div>
  );
}
