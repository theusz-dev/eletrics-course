/**
 * Lessons 34.3 and 34.4: the twisted nematic cell and the passive matrix.
 *
 * The cell's response to the RMS voltage across it is modelled with a
 * smooth step between V10 (molecules start to tilt, 10 % of the effect) and
 * V90 (90 % of the effect), values typical of a TN mixture for 5 V displays.
 * The passive-matrix limit is the Alt and Pleshko result: with N rows, the
 * best ratio between the RMS voltage of a selected and of an unselected
 * pixel is √((√N + 1)/(√N − 1)).
 */

export const V10 = 1.5;
export const V90 = 2.25;

const smooth = (x: number) => {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * (3 - 2 * t);
};

/** How much the molecules turned to follow the field (0 = twisted, 1 = upright). */
export function tilt(vrms: number): number {
  // The smooth step goes 10 % → 90 % between 0,196 and 0,804 of its range.
  const a = 0.196;
  const b = 0.804;
  const start = V10 - ((V90 - V10) * a) / (b - a);
  const span = (V90 - V10) / (b - a);
  return smooth((vrms - start) / span);
}

export type Polarizers = 'cruzados' | 'paralelos';

/**
 * Fraction of the light that leaves the second polarizer, relative to the
 * most the cell can pass. Crossed polarizers: bright with no voltage
 * ("normally white", calculators and watches); parallel: the opposite.
 */
export function transmission(vrms: number, polarizers: Polarizers = 'cruzados'): number {
  const f = tilt(vrms);
  return polarizers === 'cruzados' ? 1 - f : f;
}

/** Twist of the molecules from the bottom to the top glass (degrees). */
export const twist = (vrms: number) => 90 * (1 - tilt(vrms));

/** Best V(selected)/V(not selected) of a passive matrix with N rows. */
export function selectionRatio(rows: number): number {
  const s = Math.sqrt(rows);
  return Math.sqrt((s + 1) / (s - 1));
}

/**
 * Contrast of a normally white passive matrix: the unselected pixels sit
 * right at V10 and the selected ones at V10 times the selection ratio.
 */
export function passiveContrast(rows: number): number {
  const off = transmission(V10);
  const on = transmission(V10 * selectionRatio(rows));
  return off / Math.max(on, 1e-3);
}

/** Time to write one row, scanning N rows R times per second (s). */
export const lineTime = (rows: number, refreshHz: number) => 1 / (rows * refreshHz);
