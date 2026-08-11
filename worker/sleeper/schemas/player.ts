import { z } from "zod";
import { nullableBoolean, nullableNumber, nullableString } from "./common";

export const sleeperPlayerSchema = z
  .object({
    player_id: nullableString,
    first_name: nullableString,
    last_name: nullableString,
    full_name: nullableString,
    position: nullableString,
    team: nullableString,
    status: nullableString,
    active: nullableBoolean,
    number: nullableNumber,
    fantasy_positions: z.array(z.string()).nullable().optional(),
  })
  .passthrough();

export type SleeperPlayer = z.infer<typeof sleeperPlayerSchema>;

export const sleeperPlayersMapSchema = z.record(z.string(), sleeperPlayerSchema);

export type SleeperPlayersMap = z.infer<typeof sleeperPlayersMapSchema>;
