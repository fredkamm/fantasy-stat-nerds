import { z } from "zod";
import { nullableNumber, nullableString, sleeperId, stringRecord } from "./common";

export const nflStateSchema = z
  .object({
    week: nullableNumber,
    season: nullableString,
    season_type: nullableString,
    league_season: nullableString,
    previous_season: nullableString,
    display_week: nullableNumber,
    leg: nullableNumber,
    season_has_scores: z.boolean().nullable().optional(),
  })
  .passthrough();

export type NflState = z.infer<typeof nflStateSchema>;

export const sleeperLeagueSchema = z
  .object({
    league_id: sleeperId,
    name: nullableString,
    status: nullableString,
    sport: nullableString,
    season: nullableString,
    season_type: nullableString,
    total_rosters: nullableNumber,
    draft_id: nullableString,
    previous_league_id: nullableString,
    /** User's custom league order from the user-leagues endpoint. */
    display_order: nullableNumber,
    avatar: nullableString,
    settings: z.record(z.string(), z.unknown()).nullable().optional(),
    scoring_settings: z.record(z.string(), z.unknown()).nullable().optional(),
    roster_positions: z.array(z.string()).nullable().optional(),
    metadata: stringRecord,
  })
  .passthrough();

export type SleeperLeague = z.infer<typeof sleeperLeagueSchema>;

export const sleeperLeagueUserSchema = z
  .object({
    user_id: sleeperId,
    username: nullableString,
    display_name: nullableString,
    avatar: nullableString,
    is_owner: z.boolean().nullable().optional(),
    is_bot: z.boolean().nullable().optional(),
    league_id: nullableString,
    metadata: stringRecord,
  })
  .passthrough();

export type SleeperLeagueUser = z.infer<typeof sleeperLeagueUserSchema>;

export const sleeperRosterSchema = z
  .object({
    roster_id: z.number(),
    owner_id: nullableString,
    league_id: nullableString,
    players: z.array(z.string()).nullable().optional(),
    starters: z.array(z.string()).nullable().optional(),
    reserve: z.array(z.string()).nullable().optional(),
    taxi: z.array(z.string()).nullable().optional(),
    keepers: z.array(z.string()).nullable().optional(),
    co_owners: z.array(z.string()).nullable().optional(),
    settings: z.record(z.string(), z.unknown()).nullable().optional(),
    metadata: stringRecord,
  })
  .passthrough();

export type SleeperRoster = z.infer<typeof sleeperRosterSchema>;
