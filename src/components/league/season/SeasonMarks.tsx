import { cn } from "../../../lib/cn";

export function RowChevron({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-2 shrink-0 rotate-45 border-t-[1.5px] border-r-[1.5px] border-[#76879b] opacity-70",
        className,
      )}
    />
  );
}

export function StatPair({ value, unit }: { value: string; unit?: string }) {
  return (
    <span className="whitespace-nowrap">
      <span className="font-display text-[15px] font-semibold tracking-[-0.02em] text-(--text-primary)">
        {value}
      </span>
      {unit ? <span className="ml-1 text-[13px] text-[#76879b]">{unit}</span> : null}
    </span>
  );
}
