/**
 * Lesson 25.4: constant current, then constant voltage (CC/CV) charge of one
 * NMC cell, and a rough estimate of its life. The life rule is a typical
 * trend, not a datasheet. Unit-tested.
 */
import { restVoltage } from './cells';
import { clamp } from './fmt';

export interface ChargeCurve {
  /** [minutes, volts] */
  volts: [number, number][];
  /** [minutes, current as a fraction of C] */
  amps: [number, number][];
  /** [minutes, state of charge 0..1] */
  soc: [number, number][];
  /** Minutes to stop (current below C/20). */
  minutes: number;
  /** Minutes until 80 %. */
  to80: number;
  /** Charge reached. */
  final: number;
}

/**
 * Simulates a CC/CV charge from `start` with current `rate` (in C: 1 C fills
 * the capacity in one hour) up to `target` volts. Internal resistance in
 * "C units": 0,1 V of drop per C, typical of an energy cell.
 */
export function chargeCurve(rate: number, target = 4.2, start = 0.1): ChargeCurve {
  const rC = 0.1;
  const dt = 0.25; // minutes
  let soc = start;
  let t = 0;
  let to80 = Number.NaN;
  const volts: [number, number][] = [];
  const amps: [number, number][] = [];
  const socs: [number, number][] = [];
  while (t < 600) {
    const ocv = restVoltage('nmc', soc);
    // Constant current until the terminal voltage hits the target, then hold it.
    const i = Math.min(rate, (target - ocv) / rC);
    if (i < 0.05) break;
    const v = ocv + i * rC;
    volts.push([t, v]);
    amps.push([t, i]);
    socs.push([t, soc]);
    if (Number.isNaN(to80) && soc >= 0.8) to80 = t;
    soc += (i * dt) / 60;
    t += dt;
  }
  return { volts, amps, soc: socs, minutes: t, to80, final: soc };
}

/**
 * Typical cycles to 80 % of the capacity for an NMC cell. Each factor is a
 * trend seen in published tests: deeper cycles, higher end voltage, heat and
 * fast charging wear the cell faster.
 */
export function cycleLife({
  depth,
  target,
  celsius,
  rate,
}: {
  /** Depth of discharge 0..1. */
  depth: number;
  /** End-of-charge voltage. */
  target: number;
  celsius: number;
  /** Charge rate in C. */
  rate: number;
}): number {
  const base = 800; // full 100 % cycles at 25 °C and 0,5 C
  const d = clamp(depth, 0.1, 1);
  const depthFactor = Math.pow(1 / d, 1.3);
  const voltFactor = Math.pow(2, (4.2 - target) / 0.1);
  const heat = Math.pow(2, -Math.max(0, celsius - 25) / 10) * (celsius < 10 ? 0.7 : 1);
  const fast = rate <= 0.5 ? 1 : 1 / (1 + (rate - 0.5) * 0.6);
  return base * depthFactor * voltFactor * heat * fast;
}

/** Energy delivered over the life, counted in full-capacity equivalents. */
export const lifetimeEquivalents = (cycles: number, depth: number) => cycles * depth;
