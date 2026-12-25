import { NBSP, formatNumber } from '../m00/formato';

/** `fmt(3.62, 'V', 2)` → "3,62 V". */
export const fmt = (value: number, unit: string, decimals = 0) =>
  `${formatNumber(value, decimals)}${NBSP}${unit}`;

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Linear interpolation in a table of [x, y] points sorted by x (clamped at the ends). */
export function interp(table: readonly (readonly [number, number])[], x: number): number {
  const first = table[0]!;
  const last = table[table.length - 1]!;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  const k = table.findIndex(([t]) => t >= x);
  const [x0, y0] = table[k - 1]!;
  const [x1, y1] = table[k]!;
  return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
}
