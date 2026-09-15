import { z } from "zod";
import {
  nullableNumber,
  nullableString,
  optionalSleeperId,
  sleeperId,
  stringRecord,
} from "./common";

export const sleeperDraftSchema = z
  .object({
    draft_id: sleeperId,
    league_id: nullableString,
    season: nullableString,
    season_type: nullableString,
    status: nullableString,
    type: nullableString,
    sport: nullableString,
    start_time: nullableNumber,
    settings: z.record(z.string(), z.unknown()).nullable().optional(),
    metadata: stringRecord,
    draft_order: z.record(z.string(), z.number()).nullable().optional(),
    slot_to_roster_id: z.record(z.string(), z.number()).nullable().optional(),
  })
  .passthrough();

export type SleeperDraft = z.infer<typeof sleeperDraftSchema>;

export const sleeperDraftPickSchema = z
  .object({
    draft_id: optionalSleeperId,
    pick_no: nullableNumber,
    round: nullableNumber,
    draft_slot: nullableNumber,
    roster_id: nullableNumber,
    player_id: optionalSleeperId,
    picked_by: optionalSleeperId,
    is_keeper: z.boolean().nullable().optional(),
    metadata: stringRecord,
  })
  .passthrough();

export type SleeperDraftPick = z.infer<typeof sleeperDraftPickSchema>;

export const sleeperTradedPickSchema = z
  .object({
    season: nullableString,
    round: nullableNumber,
    roster_id: nullableNumber,
    owner_id: nullableNumber,
    previous_owner_id: nullableNumber,
    /** Sleeper sends this as a number on draft traded-pick rows. */
    draft_id: optionalSleeperId,
  })
  .passthrough();

export type SleeperTradedPick = z.infer<typeof sleeperTradedPickSchema>;
