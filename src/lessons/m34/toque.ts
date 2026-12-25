/**
 * Lesson 34.8: the two ways a capacitive panel scans its grid of 12 column
 * electrodes and 8 row electrodes. Self capacitance measures each electrode
 * on its own (20 measurements) and knows which columns and which rows have a
 * finger, but not which column goes with which row: two fingers on a
 * diagonal give four candidates. Mutual capacitance measures every crossing
 * (96 measurements) and finds each finger. Also the resistive panel read by
 * a 10-bit converter.
 */

export const COLS = 12;
export const ROWS = 8;

export type Scan = 'propria' | 'mutua';
export type Cell = readonly [col: number, row: number];

export const measurements = (scan: Scan) => (scan === 'propria' ? COLS + ROWS : COLS * ROWS);

export interface TouchResult {
  /** Points the controller reports as touches. */
  reported: Cell[];
  /** Reported points where there is no finger. */
  ghosts: Cell[];
}

const key = (c: Cell) => `${c[0]},${c[1]}`;

export function locate(fingers: Cell[], scan: Scan): TouchResult {
  if (scan === 'mutua') return { reported: [...fingers], ghosts: [] };
  const cols = [...new Set(fingers.map((f) => f[0]))].sort((a, b) => a - b);
  const rows = [...new Set(fingers.map((f) => f[1]))].sort((a, b) => a - b);
  const reported = cols.flatMap((c) => rows.map((r) => [c, r] as const));
  const real = new Set(fingers.map(key));
  return { reported, ghosts: reported.filter((p) => !real.has(key(p))) };
}

/** Resistive panel: the converter reads the fraction of the reference at the finger. */
export const ADC_MAX = 1023;
export const adcCode = (position: number) =>
  Math.round(ADC_MAX * Math.min(Math.max(position, 0), 1));
/** Width (mm) of a 4,3" resistive panel, typical: 95 mm. */
export const PANEL_WIDTH = 95;
export const positionMm = (code: number) => (code / ADC_MAX) * PANEL_WIDTH;
