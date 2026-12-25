/**
 * Lessons 25.3 and 25.9: a 10S4P bicycle pack (ten groups of four 18650 in
 * parallel, 36 V) under a load, watched by its BMS. Each group has its own
 * capacity, charge and resistance; a weak group sags first under load and
 * trips the low-voltage limit while the others still have charge.
 * Unit-tested.
 */
import { CHEMISTRIES, restVoltage } from './cells';

export const GROUPS = 10;
/** Healthy group: four 3,0 Ah cells, 30 mΩ each in parallel, plus strips. */
export const GROUP_AH = 12;
export const GROUP_R = 0.009;
/** BMS limits per group (typical for NMC). */
export const CELL_HIGH = 4.25;
export const CELL_LOW = 2.8;
/** Discharge current limit of the BMS (A). */
export const BMS_AMPS = 40;

export interface Group {
  /** Capacity (Ah). */
  ah: number;
  /** Charge now (Ah). */
  q: number;
  /** Internal resistance of the group (Ω). */
  r: number;
}

export function freshPack(soc = 1): Group[] {
  return Array.from({ length: GROUPS }, () => ({ ah: GROUP_AH, q: GROUP_AH * soc, r: GROUP_R }));
}

/**
 * A pack with group `index` (0-based) aged: `capacity` of the original Ah and
 * `resistanceFactor` times the resistance. Aged cells lose capacity and gain
 * resistance together; a group with one cell open has 0,75 and 1,33.
 */
export function agedPack(
  index: number,
  capacity: number,
  resistanceFactor: number,
  soc = 1,
): Group[] {
  return freshPack(soc).map((g, i) =>
    i === index ? { ah: g.ah * capacity, q: g.ah * capacity * soc, r: g.r * resistanceFactor } : g,
  );
}

export const groupSoc = (g: Group) => g.q / g.ah;
export const restOf = (g: Group) => restVoltage('nmc', groupSoc(g));

/** Voltage of each group with `amps` flowing out (positive) or in (negative). */
export function groupVoltages(pack: readonly Group[], amps: number): number[] {
  return pack.map((g) => restOf(g) - amps * g.r);
}

export type Trip = 'low' | 'high' | 'current' | null;

/** What the BMS does at this current: it watches every group, not just the total. */
export function bmsCheck(pack: readonly Group[], amps: number): Trip {
  if (amps > BMS_AMPS) return 'current';
  const v = groupVoltages(pack, amps);
  if (v.some((x) => x < CELL_LOW)) return 'low';
  if (v.some((x) => x > CELL_HIGH)) return 'high';
  return null;
}

export interface Ride {
  /** Watt-hours delivered until the BMS cut. */
  wh: number;
  /** Ah delivered. */
  ah: number;
  /** Why it stopped. */
  stop: Trip | 'empty';
  /** Group that reached the limit first (0-based), if any. */
  culprit: number | null;
  pack: Group[];
}

/** Discharges at constant current until the BMS cuts. */
export function ride(start: readonly Group[], amps: number): Ride {
  const pack = start.map((g) => ({ ...g }));
  const dq = 0.01;
  let ah = 0;
  let wh = 0;
  for (let n = 0; n < 20000; n++) {
    const v = groupVoltages(pack, amps);
    const low = v.findIndex((x) => x < CELL_LOW);
    if (amps > BMS_AMPS) return { wh, ah, stop: 'current', culprit: null, pack };
    if (low >= 0) return { wh, ah, stop: 'low', culprit: low, pack };
    if (pack.some((g) => g.q <= 0)) return { wh, ah, stop: 'empty', culprit: null, pack };
    const total = v.reduce((a, b) => a + b, 0);
    wh += total * dq;
    ah += dq;
    for (const g of pack) g.q -= dq;
  }
  return { wh, ah, stop: 'empty', culprit: null, pack };
}

/** Charges at constant current until the first group reaches the top (no balancing). */
export function charge(start: readonly Group[], amps = 2): Group[] {
  const pack = start.map((g) => ({ ...g }));
  const full = CHEMISTRIES.nmc.full;
  for (let n = 0; n < 20000; n++) {
    if (groupVoltages(pack, -amps).some((x) => x >= full) || pack.some((g) => g.q >= g.ah))
      return pack;
    for (const g of pack) g.q += 0.01;
  }
  return pack;
}

/** Load current of a bicycle at a given power (W) and pack voltage. */
export const ampsFor = (watts: number, volts: number) => watts / volts;
