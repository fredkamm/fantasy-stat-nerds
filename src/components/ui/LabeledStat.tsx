import { cn } from "../../lib/cn";

export function LabeledStat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        {label}
      </p>
      <p className="font-stat text-sm font-semibold text-(--text-primary)">{value}</p>
    </div>
  );
}
