/**
 * Lessons 33.4 and 33.5: a synchronous generator on a strong grid, in per
 * unit (1 pu = the machine's rating), and the moment of closing its breaker.
 * Round-rotor model with the synchronous reactance; good enough to show the
 * load angle, the reactive power set by the field and the loss of
 * synchronism. Pure functions, tested in m33.test.ts.
 */

/** Typical synchronous reactance of a hydro generator (pu). */
export const XS = 1.0;
/** Typical subtransient reactance: what limits the current at the closing instant (pu). */
export const XD2 = 0.25;

export interface GridOperation {
  /** Active power the turbine pushes in (pu). */
  p: number;
  /** Internal voltage set by the field current (pu, 1 = rated voltage with no load). */
  e: number;
  /** Grid voltage (pu). */
  v?: number;
  x?: number;
}

export interface GridResult {
  /** False when the turbine pushes more than the magnetic link can hold. */
  stable: boolean;
  /** Load angle between the internal voltage and the grid (degrees). */
  delta: number;
  /** Reactive power delivered to the grid (pu); negative = absorbed. */
  q: number;
  /** Stator current (pu). */
  i: number;
  /** Power factor (0 to 1). */
  pf: number;
  /** Largest power this field can hold (pu): E·V/X. */
  pMax: number;
}

export function onGrid({ p, e, v = 1, x = XS }: GridOperation): GridResult {
  const pMax = (e * v) / x;
  const ratio = p / pMax;
  if (ratio > 1) return { stable: false, delta: 90, q: 0, i: Number.NaN, pf: Number.NaN, pMax };
  const d = Math.asin(ratio);
  const q = (e * v * Math.cos(d) - v * v) / x;
  const i = Math.hypot(p, q) / v;
  return {
    stable: true,
    delta: (d * 180) / Math.PI,
    q,
    i,
    pf: i > 0 ? p / (i * v) : 1,
    pMax,
  };
}

/** Field (pu) that makes the machine deliver `q` at power `p`: inverse of onGrid. */
export function fieldFor(p: number, q: number, v = 1, x = XS): number {
  // E∠δ = V + jX·I*, with S = P + jQ = V·I*  →  E = |V + X·Q/V + j·X·P/V|
  return Math.hypot(v + (x * q) / v, (x * p) / v);
}

// --- 33.5: synchronising ------------------------------------------------

export interface SyncState {
  /** Generator voltage (pu). */
  vg: number;
  /** Phase of the generator against the grid at the closing instant (degrees). */
  angle: number;
  /** Generator frequency minus the grid's (Hz). */
  slip: number;
}

/** Voltage across the open breaker: |Vg∠θ − 1∠0| (pu). The dark lamp sees this. */
export function breakerVoltage(vg: number, angle: number): number {
  const a = (angle * Math.PI) / 180;
  return Math.hypot(vg * Math.cos(a) - 1, vg * Math.sin(a));
}

/** Current surge at the closing instant, in multiples of the rated current. */
export function closingCurrent(vg: number, angle: number, x = XD2): number {
  return breakerVoltage(vg, angle) / x;
}

/** Typical limits of a synchronism check relay. */
export const SYNC_LIMITS = { voltage: 0.05, angle: 10, slip: 0.1 };

export type SyncVerdict = 'ok' | 'tranco' | 'desastre';

/**
 * Within the limits: a smooth closing. A little outside: a jolt the machine
 * survives but should not see. Far out of phase: a surge of several times the
 * rated current and a torque that can twist the shaft.
 */
export function closingVerdict(s: SyncState): SyncVerdict {
  const angle = Math.abs(wrapAngle(s.angle));
  const ok =
    Math.abs(s.vg - 1) <= SYNC_LIMITS.voltage &&
    angle <= SYNC_LIMITS.angle &&
    Math.abs(s.slip) <= SYNC_LIMITS.slip;
  if (ok) return 'ok';
  return closingCurrent(s.vg, s.angle) > 2 ? 'desastre' : 'tranco';
}

/** Angle in (−180°, 180°]. */
export function wrapAngle(a: number): number {
  let r = ((a % 360) + 360) % 360;
  if (r > 180) r -= 360;
  return r;
}
