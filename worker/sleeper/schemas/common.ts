import { z } from "zod";

/** Accept numbers encoded as strings in some historical payloads. */
export const sleeperId = z.union([z.string(), z.number()]).transform(String);

/** Same as sleeperId, but Sleeper omits or nulls this on some traded-pick rows. */
export const optionalSleeperId = z
  .union([z.string(), z.number()])
  .nullable()
  .optional()
  .transform((value) => {
    if (value === undefined || value === null) return value;
    return String(value);
  });

export const nullableString = z.string().nullable().optional();
export const nullableNumber = z.number().nullable().optional();
export const nullableBoolean = z.boolean().nullable().optional();

export const stringRecord = z.record(z.string(), z.unknown()).nullable().optional();
