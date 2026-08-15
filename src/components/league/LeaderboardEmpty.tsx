export function LeaderboardEmpty({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-(--border) bg-(--surface-elevated) px-5 py-6 text-center">
      <p className="font-display font-semibold text-(--text-primary)">{title}</p>
    </div>
  );
}
