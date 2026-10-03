import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

export function OpenInSleeper({
  leagueId,
  inset = true,
}: {
  leagueId: string;
  inset?: boolean;
}) {
  return (
    <a
      href={`https://sleeper.com/leagues/${leagueId}`}
      target="_blank"
      rel="noreferrer"
      className={
        inset
          ? "mx-4 mb-4 flex min-h-12 items-center justify-center gap-2 rounded-lg border border-(--accent) text-sm font-semibold text-(--accent)"
          : "flex min-h-12 items-center justify-center gap-2 rounded-lg border border-(--accent) text-sm font-semibold text-(--accent)"
      }
    >
      Open in Sleeper
      <ExternalLink aria-hidden className="size-4" />
    </a>
  );
}

export function ToolLeagueCard({
  leagueId,
  missing,
  children,
}: {
  leagueId: string;
  missing: boolean;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
      {missing ? (
        <p className="px-4 py-4 text-sm text-(--text-secondary)">
          We couldn&apos;t find your roster in this league.
        </p>
      ) : (
        <div className="divide-y divide-(--border)">{children}</div>
      )}
      <OpenInSleeper leagueId={leagueId} />
    </section>
  );
}
