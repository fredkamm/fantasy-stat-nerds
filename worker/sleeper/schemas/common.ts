import { z } from "zod";

/** Accept numbers encoded as strings in some historical payloads. */
export const sleeperId = z.union([z.string(), z.number()]).transform(String);

export const nullableString = z.string().nullable().optional();
export const nullableNumber = z.number().nullable().optional();
export const nullableBoolean = z.boolean().nullable().optional();

export const stringRecord = z.record(z.string(), z.unknown()).nullable().optional();
