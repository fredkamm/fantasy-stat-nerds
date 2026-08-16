import type { LucideIcon } from "lucide-react";
import type { ChampionPreview } from "../../../shared/api/overview";
import { Card } from "../ui/Card";
import { IconWell, type IconTone } from "../ui/IconWell";
import { ManagerName } from "./ManagerName";

export function FinishHighlight({
  label,
  icon,
  iconTone,
  finish,
  leagueId,
  empty,
  detail,
  showSeason = true,
}: {
  label: string;
  icon: LucideIcon;
  iconTone: IconTone;
  finish: ChampionPreview | null;
  leagueId: string;
  empty: string;
  detail?: string;
  showSeason?: boolean;
}) {
  const subtitle = [
    showSeason ? (finish?.season ?? "Unknown season") : null,
    detail,
  ]
    .filter((part): part is string => Boolean(part))
    .join(" · ");

  return (
    <Card className="space-y-3 sm:p-5">
      <div className="flex items-center gap-3">
        <IconWell icon={icon} tone={iconTone} />
        <p className="text-xs font-semibold tracking-[0.14em] text-(--text-secondary) uppercase">
          {label}
        </p>
      </div>
      {finish?.managerId ? (
        <div className="space-y-1">
          <p className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
            <ManagerName
              leagueId={leagueId}
              managerId={finish.managerId}
              displayName={finish.displayName}
              username={finish.username}
            />
          </p>
          {subtitle ? <p className="text-sm text-(--text-secondary)">{subtitle}</p> : null}
        </div>
      ) : (
        <p className="text-sm text-(--text-secondary)">{empty}</p>
      )}
    </Card>
  );
}
