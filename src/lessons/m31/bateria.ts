/**
 * Lesson 31.3: the battery over a few orbits. The satellite enters the sun at
 * the start of each orbit, charges with what the cells give beyond the load
 * (95 % charge efficiency, the rest is dumped once full) and runs on the
 * battery in the shadow. Cycle life is a rough typical rule for lithium-ion
 * cells, 1.000 cycles at full depth and four times as many at half depth.
 */
import { eclipseFraction, orbitsPerDay, period } from './orbita';

export const CHARGE_EFFICIENCY = 0.95;
export const CAPACITIES_WH = [10, 20, 40] as const;

/** Typical cycles to 80 % of the capacity at a given depth of discharge (0 to 1). */
export const cycleLife = (dod: number) => Math.min(1000 / Math.max(dod, 0.01) ** 2, 200000);

export interface BatterySetup {
  capacityWh: number;
  /** Power from the cells in the sun (W). */
  sunW: number;
  loadW: number;
  hKm: number;
  orbits?: number;
}

export interface BatteryRun {
  /** Minutes from the start. */
  t: number[];
  /** State of charge, 0 to 1. */
  soc: number[];
  /** Minutes at which each eclipse starts and ends. */
  eclipses: [number, number][];
  /** Depth of discharge of the last orbit (0 to 1). */
  dod: number;
  /** Energy the battery gains (positive) or loses per orbit once settled (Wh). */
  balanceWh: number;
  /** True when the battery runs flat within the orbits shown. */
  flat: boolean;
  cyclesPerYear: number;
  lifeYears: number;
}

export function runBattery(s: BatterySetup): BatteryRun {
  const orbits = s.orbits ?? 6;
  const tOrbit = period(s.hKm) / 60;
  const f = eclipseFraction(s.hKm);
  const sunMin = (1 - f) * tOrbit;
  const dt = tOrbit / 120;
  const t: number[] = [];
  const soc: number[] = [];
  const eclipses: [number, number][] = [];
  let e = s.capacityWh;
  let flat = false;
  let lastMin = 1;
  let lastMax = 0;
  for (let k = 0; k < orbits; k++) {
    eclipses.push([k * tOrbit + sunMin, (k + 1) * tOrbit]);
    if (k === orbits - 1) {
      lastMin = 1;
      lastMax = 0;
    }
    for (let i = 0; i < 120; i++) {
      const minute = k * tOrbit + i * dt;
      const inSun = i * dt < sunMin;
      const net = (inSun ? s.sunW : 0) - s.loadW;
      const de = (net > 0 ? net * CHARGE_EFFICIENCY : net) * (dt / 60);
      e = Math.min(s.capacityWh, Math.max(0, e + de));
      if (e === 0) flat = true;
      t.push(minute);
      soc.push(e / s.capacityWh);
      if (k === orbits - 1) {
        lastMin = Math.min(lastMin, e / s.capacityWh);
        lastMax = Math.max(lastMax, e / s.capacityWh);
      }
    }
  }
  t.push(orbits * tOrbit);
  soc.push(e / s.capacityWh);
  const surplus = Math.max(0, s.sunW - s.loadW) * (sunMin / 60) * CHARGE_EFFICIENCY;
  const deficitSun = Math.max(0, s.loadW - s.sunW) * (sunMin / 60);
  const deficitShadow = s.loadW * ((f * tOrbit) / 60);
  const balanceWh = surplus - deficitSun - deficitShadow;
  // Settled depth: what one eclipse takes, when the sun refills the battery.
  const dod = balanceWh >= 0 ? Math.min(1, deficitShadow / s.capacityWh) : lastMax - lastMin;
  const cyclesPerYear = orbitsPerDay(s.hKm) * 365;
  return {
    t,
    soc,
    eclipses,
    dod,
    balanceWh,
    flat,
    cyclesPerYear,
    lifeYears: cycleLife(dod) / cyclesPerYear,
  };
}
