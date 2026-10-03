import { useState } from "react";
import { cn } from "../../lib/cn";
import { initials } from "../../lib/format/managerLabel";

function avatarUrl(
  playerId: string | null | undefined,
  position: string | null | undefined,
  team: string | null | undefined,
): string | null {
  if (position === "DEF") {
    const code = team?.trim().toLowerCase();
    return code ? `https://sleepercdn.com/images/team_logos/nfl/${code}.png` : null;
  }
  const id = playerId?.trim();
  return id ? `https://sleepercdn.com/content/nfl/players/thumb/${id}.jpg` : null;
}

export function PlayerAvatar({
  playerId,
  name,
  position,
  team,
  size,
  className,
}: {
  playerId: string | null | undefined;
  name: string;
  position: string | null | undefined;
  team: string | null | undefined;
  size: number;
  className?: string;
}) {
  const url = avatarUrl(playerId, position, team);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const box = { width: size, height: size };
  if (url && failedUrl !== url) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        width={size}
        height={size}
        style={box}
        className={cn(
          "shrink-0 rounded-full bg-(--accent-soft) object-cover ring-1 ring-(--border)",
          className,
        )}
        onError={() => setFailedUrl(url)}
      />
    );
  }
  return (
    <div
      style={box}
      className={cn(
        "font-display flex shrink-0 items-center justify-center rounded-full bg-(--accent-soft) text-xs font-semibold text-(--accent) ring-1 ring-(--border)",
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </div>
  );
}
