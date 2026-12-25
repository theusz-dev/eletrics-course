/**
 * Lesson 25.5: six-step commutation of a brushless (BLDC) hub motor with three
 * hall sensors. Each 60° of electrical angle has one hall code, and the
 * controller drives one phase to + and another to −. Unit-tested.
 */

export type Drive = '+' | '−' | '0';

/** Hall code (A B C) and phase drive per 60° step, a common 120° sensor layout. */
export const STEPS: readonly { hall: [0 | 1, 0 | 1, 0 | 1]; drive: [Drive, Drive, Drive] }[] = [
  { hall: [1, 0, 1], drive: ['+', '−', '0'] },
  { hall: [1, 0, 0], drive: ['+', '0', '−'] },
  { hall: [1, 1, 0], drive: ['0', '+', '−'] },
  { hall: [0, 1, 0], drive: ['−', '+', '0'] },
  { hall: [0, 1, 1], drive: ['−', '0', '+'] },
  { hall: [0, 0, 1], drive: ['0', '−', '+'] },
];

export const stepAt = (electricalDeg: number) =>
  Math.floor((((electricalDeg % 360) + 360) % 360) / 60);

/** Hall code as read, with one sensor stuck (index) or none. */
export function readHall(step: number, stuck: number | null, stuckValue: 0 | 1 = 0) {
  const h = [...STEPS[step]!.hall] as (0 | 1)[];
  if (stuck !== null) h[stuck] = stuckValue;
  return h;
}

/** The step the controller believes from a hall code; null for an invalid code (000 or 111). */
export function decode(hall: readonly (0 | 1)[]): number | null {
  const k = STEPS.findIndex((s) => s.hall.every((b, i) => b === hall[i]));
  return k < 0 ? null : k;
}

/**
 * Torque produced (fraction of the best) when the controller drives the
 * pattern of step `believed` while the rotor is really at step `real`. The
 * right step gives 1; the neighbour about 0,5; two steps off, nothing useful
 * or backwards.
 */
export function torque(real: number, believed: number | null): number {
  if (believed === null) return 0;
  const off = (((believed - real) % 6) + 6) % 6;
  return [1, 0.5, -0.5, -1, -0.5, 0.5][off]!;
}

/** Average torque over a turn with one hall sensor stuck: the stutter of a bad sensor. */
export function averageTorque(stuck: number | null, stuckValue: 0 | 1 = 0): number {
  let sum = 0;
  for (let s = 0; s < 6; s++) sum += Math.max(0, torque(s, decode(readHall(s, stuck, stuckValue))));
  return sum / 6;
}

/** No-load speed (rpm) of a hub motor with constant kv (rpm per volt). */
export const noLoadRpm = (volts: number, kv: number) => volts * kv;

/** Road speed (km/h) of a wheel of diameter `inches` turning at `rpm`. */
export const wheelKmh = (rpm: number, inches: number) =>
  (rpm * Math.PI * inches * 0.0254 * 60) / 1000;
