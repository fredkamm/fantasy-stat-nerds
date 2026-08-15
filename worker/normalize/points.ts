/** Sleeper standings compare fantasy points at two-decimal precision. */
export function sleeperPoints(value: number): number {
  return Math.round(value * 100) / 100;
}
