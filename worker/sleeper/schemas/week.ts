import { z } from "zod";
import { nullableBoolean, nullableNumber, nullableString } from "./common";

export const sleeperWeekScoreSchema = z
  .object({
    start_time: nullableNumber,
    status: nullableString,
    metadata: z
      .object({
        home_team: nullableString,
        away_team: nullableString,
        date_time: nullableString,
        canceled: nullableBoolean,
        is_over: nullableBoolean,
        is_in_progress: nullableBoolean,
        has_started: nullableBoolean,
      })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();

export type SleeperWeekScore = z.infer<typeof sleeperWeekScoreSchema>;

/** Player id to stat line. Only numeric stats are kept. */
export const sleeperStatMapSchema = z.record(
  z.string(),
  z.record(z.string(), z.unknown()),
);

export type SleeperStatMap = z.infer<typeof sleeperStatMapSchema>;

export const sleeperTrendingSchema = z.array(
  z
    .object({
      player_id: nullableString,
      count: nullableNumber,
    })
    .passthrough(),
);

export type SleeperTrendingRow = z.infer<typeof sleeperTrendingSchema>[number];

export const sleeperResearchSchema = z.record(z.string(), z.unknown());
