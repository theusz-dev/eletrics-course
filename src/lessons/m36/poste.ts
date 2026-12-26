/**
 * Lesson 36.8: the pole transformer of a street and the voltage at the last
 * house. A three-phase transformer (13,8 kV to 220/127 V, 3,5 % impedance)
 * in the middle of the street feeds the houses spread evenly on both sides
 * by a multiplexed aluminium cable of 70 mm² (0,443 Ω/km per conductor).
 * The houses are shared evenly among the phases (balanced, no current in the
 * neutral), power factor 0,95. A load spread evenly along a cable drops half
 * of what it would drop if it were all at the end. The demand per house is
 * the diversified demand of a street (not every appliance at once), by hour,
 * with the electric showers of a winter evening. The transformer leaves the
 * factory tap at 3 % above 127 V, as distributors usually do. Typical values.
 */

export const NOMINAL = 127;
export const NO_LOAD = 127 * 1.03;
export const CABLE_OHMS_PER_KM = 0.443;
export const PF = 0.95;
const R_PU = 0.015;
const X_PU = 0.031;
const SIN = Math.sqrt(1 - PF ** 2);

/** Adequate band of the delivered voltage for 220/127 V (PRODIST, módulo 8). */
export const ADEQUATE = { min: 117, max: 133 } as const;

export const TRANSFORMERS = [30, 45, 75, 112.5] as const;

/** Diversified demand per house (kW) by hour, summer and winter (with showers). */
export const DEMAND = {
  verao: [
    0.55, 0.5, 0.45, 0.45, 0.45, 0.5, 0.65, 0.7, 0.65, 0.6, 0.65, 0.75, 0.8, 0.8, 0.85, 0.9, 0.95,
    1.05, 1.25, 1.4, 1.45, 1.35, 1.05, 0.75,
  ],
  inverno: [
    0.45, 0.4, 0.38, 0.38, 0.4, 0.6, 1.1, 1.2, 0.8, 0.6, 0.6, 0.7, 0.75, 0.7, 0.7, 0.75, 0.85, 1.1,
    1.7, 2.05, 1.9, 1.5, 1.0, 0.65,
  ],
} as const;

export type Season = keyof typeof DEMAND;

export interface StreetInput {
  houses: number;
  /** Total length of the street (m); the transformer is in the middle. */
  length: number;
  kva: number;
  hour: number;
  season: Season;
}

export type VoltageStatus = 'adequada' | 'baixa' | 'alta';

export interface StreetResult {
  /** Total demand (kW). */
  demand: number;
  /** Load of the transformer (fraction of its kVA). */
  loading: number;
  /** Current per phase leaving the transformer (A). */
  current: number;
  /** Phase-to-neutral voltage at the pole and at the last house (V). */
  atPole: number;
  atLastHouse: number;
  status: VoltageStatus;
  overloaded: boolean;
}

export function street(i: StreetInput): StreetResult {
  const demand = i.houses * DEMAND[i.season][i.hour]!;
  const kva = demand / PF;
  const loading = kva / i.kva;
  const current = (kva * 1000) / (3 * NOMINAL);
  const atPole = NO_LOAD - NOMINAL * loading * (R_PU * PF + X_PU * SIN);
  // Half the current goes each way, over half the street, spread evenly.
  const r = (CABLE_OHMS_PER_KM * (i.length / 2)) / 1000;
  const cableDrop = (current / 2) * r * 0.5 * PF;
  const atLastHouse = atPole - cableDrop;
  const status: VoltageStatus =
    atLastHouse < ADEQUATE.min ? 'baixa' : atLastHouse > ADEQUATE.max ? 'alta' : 'adequada';
  return { demand, loading, current, atPole, atLastHouse, status, overloaded: loading > 1.2 };
}
