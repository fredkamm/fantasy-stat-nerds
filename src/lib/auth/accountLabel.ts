import type { MeResponse } from "../../../shared/api/account";

export function accountDisplayName(me: MeResponse): string {
  const username = me.sleeper?.username.trim();
  if (username) return username;
  const local = me.user.email.split("@")[0]?.trim();
  return local || me.user.email;
}
