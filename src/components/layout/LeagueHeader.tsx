import { Badge } from "../ui/Badge";

type LeagueHeaderProps = {
  name: string;
  season: string;
  scoring: string;
  founded: string;
};

export function LeagueHeader({ name, season, scoring, founded }: LeagueHeaderProps) {
  return (
    <div className="mb-4 space-y-3 border-b border-(--border) pb-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-[0.14em] text-(--accent) uppercase">
          League
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{name}</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone="accent">{season} season</Badge>
        <Badge>{scoring}</Badge>
        <Badge>Founded {founded}</Badge>
      </div>
    </div>
  );
}
