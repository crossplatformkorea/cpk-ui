/** Limits a value to the range 0 to 1. Anything that is not a number is 0. */
export function clampProgress(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}
