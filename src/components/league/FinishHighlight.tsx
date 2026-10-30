import type { LucideIcon } from "lucide-react";
import type { ChampionPreview } from "../../../shared/api/overview";
import { cn } from "../../lib/cn";
import { Card } from "../ui/Card";
import { IconWell, type IconTone } from "../ui/IconWell";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerName } from "./ManagerName";

export function FinishHighlight({
  label,
  icon,
  iconTone,
  finish,
  avatarUrl,
  leagueId,
  empty,
  detail,
  showSeason = true,
  nameClassName,
}: {
  label: string;
  icon?: LucideIcon;
  iconTone?: IconTone;
  finish: ChampionPreview | null;
  /** When set, show the manager photo (or initials) the way leaguemates does. */
  avatarUrl?: string | null;
  leagueId: string;
  empty: string;
  detail?: string;
  showSeason?: boolean;
  /** Override manager name color (e.g. gold for champion). */
  nameClassName?: string;
}) {
  const subtitle = [showSeason ? (finish?.season ?? "Unknown season") : null, detail]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
  const showAvatar = avatarUrl !== undefined && Boolean(finish?.managerId);

  return (
    <Card padded={false} className="p-3 sm:p-4">
      <div className={cn(showAvatar || icon ? "flex items-center gap-3" : "space-y-1")}>
        {showAvatar && finish ? (
          <ManagerAvatar
            url={avatarUrl}
            displayName={finish.displayName}
            username={finish.username}
            size="sm"
          />
        ) : icon && iconTone ? (
          <IconWell icon={icon} tone={iconTone} />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.14em] text-(--text-secondary) uppercase">
            {label}
          </p>
          {finish?.managerId ? (
            <>
              <p
                className={cn(
                  "font-display truncate text-lg font-semibold tracking-tight",
                  nameClassName ?? "text-(--text-primary)",
                )}
              >
                <ManagerName
                  leagueId={leagueId}
                  managerId={finish.managerId}
                  displayName={finish.displayName}
                  username={finish.username}
                />
              </p>
              {subtitle ? (
                <p className="truncate text-sm text-(--text-secondary)">{subtitle}</p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-(--text-secondary)">{empty}</p>
          )}
        </div>
      </div>
    </Card>
  );
}
