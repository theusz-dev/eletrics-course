/**
 * Lesson 36.5: the sag of a 138 kV span against the conductor temperature.
 * Parabolic approximation of the catenary: sag D = w·L²/(8·H), and the
 * length of the cable S = L + 8·D²/(3·L). Heating stretches the cable by its
 * coefficient of expansion (about 19 µm/m per °C for aluminium with a steel
 * core); the extra length becomes sag. Tension changes and creep are left
 * out, which is what the lesson says. The conductor temperature comes from
 * the ambient, the sun and the Joule heating, a simplified heat balance that
 * reaches about 75 °C at the ampacity on a hot day. Typical values, not of a
 * given line.
 */

export const SPAN = 400;
/** Sag at the reference temperature (m). */
export const SAG_REF = 8;
export const T_REF = 15;
export const ALPHA = 18.9e-6;
/** Height of the lowest cable at the tower (m). */
export const ATTACH = 25;
/** Ampacity of the CAA 322 mm² conductor (A), typical. */
export const AMPACITY = 790;
/** Air gap a 138 kV conductor can jump to a tree (m), with margin. */
export const FLASH_GAP = 1.5;
/** Typical project clearance from the 138 kV cable to vegetation (m). */
export const SAFE_GAP = 4;

export const cableLength = (sag: number, span = SPAN) => span + (8 * sag ** 2) / (3 * span);
export const sagOf = (length: number, span = SPAN) =>
  Math.sqrt(Math.max(0, (3 * span * (length - span)) / 8));

/** Conductor temperature (°C) from the ambient (°C) and the current (A). */
export const conductorTemperature = (ambient: number, current: number) =>
  ambient + 10 + 30 * (current / AMPACITY) ** 2;

/** Sag (m) at a conductor temperature (°C). */
export function sagAt(temperature: number): number {
  const s0 = cableLength(SAG_REF);
  return sagOf(s0 * (1 + ALPHA * (temperature - T_REF)));
}

/** Height of the cable at a fraction x of the span (0 to 1), parabola (m). */
export const heightAt = (x: number, sag: number) => ATTACH - 4 * sag * x * (1 - x);

export type GapStatus = 'folga' | 'pouca' | 'arco';

export interface SpanResult {
  temperature: number;
  sag: number;
  /** Lowest point of the cable (m). */
  lowest: number;
  /** Distance from the cable to the top of the tree, under mid-span (m). */
  gap: number;
  status: GapStatus;
}

export function span(ambient: number, current: number, tree: number): SpanResult {
  const temperature = conductorTemperature(ambient, current);
  const sag = sagAt(temperature);
  const lowest = ATTACH - sag;
  const gap = lowest - tree;
  const status: GapStatus = gap < FLASH_GAP ? 'arco' : gap < SAFE_GAP ? 'pouca' : 'folga';
  return { temperature, sag, lowest, gap, status };
}

/**
 * Typical number of glass discs (146 mm each) in a suspension string at each
 * voltage: about one disc per 13 to 15 kV, more where there is pollution or
 * salt.
 */
export const DISCS: Record<number, number> = { 69: 6, 138: 10, 230: 16, 500: 26 };
