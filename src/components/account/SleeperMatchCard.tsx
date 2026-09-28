import { countLabel } from "../../lib/format/count";
import { ManagerAvatar } from "../league/ManagerAvatar";

export function SleeperMatchCard({
  username,
  avatarUrl,
  leagueCount,
}: {
  username: string;
  avatarUrl: string | null;
  leagueCount: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-(--accent)/35 bg-(--surface) p-3">
      <ManagerAvatar
        size="match"
        url={avatarUrl}
        displayName={username}
        username={username}
      />
      <div className="min-w-0 text-left">
        <p className="truncate font-bold text-(--text-primary)">{username}</p>
        <p className="text-[13px] text-(--text-secondary)">
          {countLabel(leagueCount, "league")} found
        </p>
      </div>
    </div>
  );
}
