import { Card } from "./Card";

type StatCardProps = {
  label: string;
  value: string;
  detail?: string;
};

export function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <Card className="space-y-1">
      <p className="text-xs font-medium tracking-wide text-(--text-secondary) uppercase">
        {label}
      </p>
      <p className="font-display text-2xl font-semibold text-(--text-primary)">{value}</p>
      {detail ? <p className="text-sm text-(--text-secondary)">{detail}</p> : null}
    </Card>
  );
}
