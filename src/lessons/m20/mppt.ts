/**
 * Lesson 20.3: the perturb-and-observe tracker climbing the curve of a string,
 * and the losses of a small grid-tie inverter. Unit-tested.
 */
import { arrayCurve, type ArrayCurve } from './strings';

export function stringOf(panels: number, shaded: number): ArrayCurve {
  return arrayCurve({
    series: panels,
    parallel: 1,
    irradiance: 1000,
    temperature: 45,
    shaded,
    bypass: true,
  });
}

/** Power (W) of the string held at voltage `v`. */
export function powerAt(curve: ArrayCurve, v: number): number {
  const pts = curve.points;
  if (v <= 0 || v >= curve.voc) return 0;
  const k = pts.findIndex((q) => q.v >= v);
  if (k <= 0) return pts[0]!.p;
  const a = pts[k - 1]!;
  const b = pts[k]!;
  return a.p + ((v - a.v) / (b.v - a.v || 1)) * (b.p - a.p);
}

export interface Tracker {
  v: number;
  p: number;
  /** Sign of the last step. */
  direction: 1 | -1;
}

export const STEP = 6;

export function startAt(curve: ArrayCurve, v: number): Tracker {
  return { v, p: powerAt(curve, v), direction: -1 };
}

/** Moves the voltage one step; turns around when the power fell. */
export function perturb(curve: ArrayCurve, t: Tracker): Tracker {
  const v = Math.min(curve.voc, Math.max(STEP, t.v + t.direction * STEP));
  const p = powerAt(curve, v);
  return { v, p, direction: p < t.p ? (-t.direction as 1 | -1) : t.direction };
}

export function run(curve: ArrayCurve, from: Tracker, steps: number): Tracker {
  let t = from;
  for (let i = 0; i < steps; i++) t = perturb(curve, t);
  return t;
}

export const RATED = 3000;

/** Efficiency of the example inverter at `watts` of input: fixed, linear and copper losses. */
export function efficiency(watts: number): number {
  if (watts <= 0) return 0;
  const losses = 12 + 0.012 * watts + 0.0000045 * watts ** 2;
  return Math.max(0, (watts - losses) / watts);
}
