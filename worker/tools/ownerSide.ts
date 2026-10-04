import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import type { SleeperLeagueUser, SleeperRoster } from "../sleeper/schemas/league";

export function ownerSide(
  roster: SleeperRoster | null,
  users: readonly SleeperLeagueUser[],
): {
  name: string;
  avatarUrl: string | null;
  displayName: string | null;
  username: string | null;
} {
  if (!roster) {
    return { name: "—", avatarUrl: null, displayName: null, username: null };
  }
  const user = users.find((row) => row.user_id === roster.owner_id);
  const displayName = user?.display_name?.trim() || null;
  const username = user?.username?.trim() || null;
  const fromMeta = user?.metadata?.team_name;
  const team = typeof fromMeta === "string" ? fromMeta.trim() : "";
  return {
    name: team || displayName || username || "—",
    avatarUrl: sleeperAvatarUrl(user?.avatar),
    displayName,
    username,
  };
}
