import { z } from "zod";
import { nullableNumber, nullableString, stringRecord } from "./common";

export const sleeperTransactionSchema = z
  .object({
    transaction_id: nullableString,
    type: nullableString,
    status: nullableString,
    created: nullableNumber,
    leg: nullableNumber,
    creator: nullableString,
    adds: z.record(z.string(), z.number()).nullable().optional(),
    drops: z.record(z.string(), z.number()).nullable().optional(),
    draft_picks: z.array(z.unknown()).nullable().optional(),
    waiver_budget: z.array(z.unknown()).nullable().optional(),
    roster_ids: z.array(z.number()).nullable().optional(),
    consenter_ids: z.array(z.number()).nullable().optional(),
    settings: z.record(z.string(), z.unknown()).nullable().optional(),
    metadata: stringRecord,
  })
  .passthrough();

export type SleeperTransaction = z.infer<typeof sleeperTransactionSchema>;
