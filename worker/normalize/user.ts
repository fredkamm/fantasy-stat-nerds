import { available, unavailable } from "../../shared/domain/availability";
import type { Manager, SleeperUser } from "../../shared/domain/user";
import type { SleeperUser as SleeperUserDto } from "../sleeper/schemas/user";
import { optionalString } from "./helpers";

export function normalizeSleeperUser(
  dto: SleeperUserDto,
  options?: { includeRaw?: boolean },
): SleeperUser {
  const managerId = dto.user_id?.trim() ?? "";
  if (!managerId) {
    return {
      managerId: "",
      username: null,
      displayName: null,
      avatar: null,
      isBot: false,
      availability: unavailable(
        "missing_field",
        "user_id is required for manager identity",
      ),
      ...(options?.includeRaw ? { raw: dto } : {}),
    };
  }

  return {
    managerId,
    username: optionalString(dto.username),
    displayName: optionalString(dto.display_name),
    avatar: optionalString(dto.avatar),
    isBot: dto.is_bot === true,
    availability: available(),
    ...(options?.includeRaw ? { raw: dto } : {}),
  };
}

export function toManager(user: SleeperUser): Manager {
  return {
    managerId: user.managerId,
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
  };
}
