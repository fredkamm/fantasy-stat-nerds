import { z } from "zod";
import { nullableBoolean, nullableString, sleeperId, stringRecord } from "./common";

export const sleeperUserSchema = z
  .object({
    user_id: sleeperId,
    username: nullableString,
    display_name: nullableString,
    avatar: nullableString,
    is_bot: nullableBoolean,
    metadata: stringRecord,
  })
  .passthrough();

export type SleeperUser = z.infer<typeof sleeperUserSchema>;
