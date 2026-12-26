/**
 * Lesson 36.3: the 138/13,8 kV transformer of a distribution substation
 * over a day, with an on-load tap changer (comutador sob carga). The load
 * curve is typical of a residential area; the transformer has 10 % of
 * impedance (almost all reactance), power factor 0,92 and taps of 1,25 % in
 * 8 steps each way. The 138 kV side also sags a little at the evening peak.
 * The bus voltage must stay in the adequate band of the medium voltage
 * (0,93 to 1,05 of the contracted voltage).
 */

export const RATED_MVA = 25;
export const TAP_STEP = 0.0125;
export const TAP_MAX = 8;
export const BAND = { min: 0.93, max: 1.05 } as const;
/** Target and dead band of the automatic voltage regulator relay. */
export const TARGET = 1.0;
export const DEAD_BAND = 0.01;

const R = 0.005;
const X = 0.1;
const PF = 0.92;
const SIN = Math.sqrt(1 - PF ** 2);

/** Load in per unit of the rating, hour by hour (0 to 23 h). */
export const LOAD_CURVE = [
  0.42, 0.38, 0.35, 0.34, 0.35, 0.42, 0.55, 0.62, 0.66, 0.68, 0.7, 0.72, 0.72, 0.7, 0.7, 0.71, 0.74,
  0.82, 0.95, 1.0, 0.97, 0.86, 0.68, 0.52,
];

/** 138 kV side in per unit: it sags a little when the whole region is at its peak. */
export const sourceVoltage = (hour: number) => 1.0 - 0.06 * (LOAD_CURVE[hour]! - 0.35);

/** Voltage drop inside the transformer (pu) for a load in pu. */
export const internalDrop = (load: number) => load * (R * PF + X * SIN);

/** 13,8 kV bus voltage (pu) at an hour, with a tap (positive raises the voltage). */
export function busVoltage(hour: number, tap: number, loadScale = 1): number {
  const load = LOAD_CURVE[hour]! * loadScale;
  return sourceVoltage(hour) * (1 + tap * TAP_STEP) - internalDrop(load);
}

/** What the automatic regulator does: the tap that brings the bus nearest to the target. */
export function autoTap(hour: number, loadScale = 1): number {
  let best = 0;
  let err = Infinity;
  for (let t = -TAP_MAX; t <= TAP_MAX; t++) {
    const e = Math.abs(busVoltage(hour, t, loadScale) - TARGET);
    // Prefer the smallest change: the relay only moves outside the dead band.
    if (e < err - 1e-9) {
      err = e;
      best = t;
    }
  }
  return best;
}

export type BusStatus = 'baixa' | 'adequada' | 'alta';
export const busStatus = (v: number): BusStatus =>
  v < BAND.min ? 'baixa' : v > BAND.max ? 'alta' : 'adequada';

/**
 * Losses of the transformer (kW): iron losses, always there while energised,
 * and copper losses, with the square of the load. Typical for 25 MVA.
 */
export const NO_LOAD_KW = 18;
export const FULL_LOAD_COPPER_KW = 120;

export function losses(load: number) {
  const iron = NO_LOAD_KW;
  const copper = FULL_LOAD_COPPER_KW * load ** 2;
  const output = RATED_MVA * 1000 * load * PF;
  return { iron, copper, efficiency: output / (output + iron + copper) };
}
