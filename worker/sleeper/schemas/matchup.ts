import { z } from "zod";
import { nullableNumber } from "./common";

export const sleeperMatchupSchema = z
  .object({
    roster_id: z.number(),
    matchup_id: nullableNumber,
    points: nullableNumber,
    custom_points: nullableNumber,
    players: z.array(z.string()).nullable().optional(),
    starters: z.array(z.string()).nullable().optional(),
    starters_points: z.array(z.number().nullable()).nullable().optional(),
    players_points: z.record(z.string(), z.number().nullable()).nullable().optional(),
  })
  .passthrough();

export type SleeperMatchup = z.infer<typeof sleeperMatchupSchema>;

export const sleeperBracketGameSchema = z
  .object({
    r: nullableNumber,
    m: nullableNumber,
    t1: nullableNumber,
    t2: nullableNumber,
    w: nullableNumber,
    l: nullableNumber,
    /** Place contested (1 = championship, 3 = 3rd place, etc.). */
    p: nullableNumber,
  })
  .passthrough();

export type SleeperBracketGame = z.infer<typeof sleeperBracketGameSchema>;
