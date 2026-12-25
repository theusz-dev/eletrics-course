/*
 * Lesson 29.7: stopping a box on a conveyor driven by an inverter, at the
 * spot where a robot picks it. The PLC reads the sensors once per scan and
 * commands the inverter through digital inputs (run, and a second preset
 * speed); the inverter follows its ramps. Pure kinematics, step 0,5 ms.
 */

/** Belt speed at 60 Hz (mm/s). */
export const V_NOMINAL = 600;
export const F_NOMINAL = 60;
/** From the PLC output switching to the inverter acting on it (typical, ms). */
export const OUTPUT_DELAY_MS = 8;
/** Below this deceleration time a drive without a braking resistor tends to trip on overvoltage (typical for this belt). */
export const MIN_SAFE_DECEL = 0.4;

export interface StopSetup {
  /** Running speed (Hz). */
  fast: number;
  /** Deceleration ramp: time from 60 Hz to 0 (s). */
  decel: number;
  scanMs: number;
  /** Use the slow-down sensor S1 and the second speed. */
  twoSpeeds: boolean;
  /** Second speed (Hz). */
  slow: number;
  /** Distance from S1 to the stop sensor S2 (mm). */
  slowDistance: number;
}

export const DEFAULT_STOP: StopSetup = {
  fast: 60,
  decel: 1,
  scanMs: 10,
  twoSpeeds: false,
  slow: 10,
  slowDistance: 400,
};

const speedOf = (hz: number) => (hz / F_NOMINAL) * V_NOMINAL;

/**
 * Where one box stops, in mm past the stop sensor S2. `phase` (0 to 1) is
 * where in the scan the box happens to reach the sensors.
 */
export function stopOne(s: StopSetup, phase: number): number {
  const dt = 0.0005;
  const accel = V_NOMINAL / s.decel; // mm/s² (the same ramp for slowing and stopping)
  const scan = s.scanMs / 1000;
  const delay = OUTPUT_DELAY_MS / 1000;
  const startX = -(s.twoSpeeds ? s.slowDistance : 0) - 400;
  let x = startX;
  let v = speedOf(s.fast);
  let t = 0;
  let nextScan = phase * scan;
  let command = speedOf(s.fast);
  const pending: { at: number; speed: number }[] = [];
  let target = v;
  while (t < 20) {
    if (t >= nextScan) {
      nextScan += scan;
      let wanted = speedOf(s.fast);
      if (s.twoSpeeds && x >= -s.slowDistance) wanted = speedOf(s.slow);
      if (x >= 0) wanted = 0;
      // The stop is kept (sealed) once seen: the box left S2 behind.
      if (command === 0) wanted = 0;
      if (wanted !== command) {
        command = wanted;
        pending.push({ at: t + delay, speed: wanted });
      }
    }
    while (pending.length && pending[0]!.at <= t) target = pending.shift()!.speed;
    if (v > target) v = Math.max(target, v - accel * dt);
    else if (v < target) v = Math.min(target, v + accel * dt);
    x += v * dt;
    t += dt;
    if (command === 0 && v === 0) break;
  }
  return x;
}

export interface StopResult {
  stops: number[];
  mean: number;
  spread: number;
  /** Speed of the belt when the box reached S2 (mm/s), worst case. */
  arrival: number;
  tripRisk: boolean;
}

export function stopMany(s: StopSetup, boxes = 20): StopResult {
  const stops = Array.from({ length: boxes }, (_, i) => stopOne(s, (i + 0.5) / boxes));
  const mean = stops.reduce((a, b) => a + b, 0) / boxes;
  const spread = Math.max(...stops) - Math.min(...stops);
  // Speed at S2: if S1 was too close, the belt is still slowing down.
  const accel = V_NOMINAL / s.decel;
  const v1 = speedOf(s.fast);
  const v2 = speedOf(s.slow);
  let arrival = v1;
  if (s.twoSpeeds) {
    const lag = s.scanMs / 1000 + OUTPUT_DELAY_MS / 1000;
    const room = s.slowDistance - v1 * lag;
    const reached = v1 ** 2 - 2 * accel * Math.max(0, room);
    arrival = Math.max(v2, Math.sqrt(Math.max(0, reached)));
    if (room <= 0) arrival = v1;
  }
  return { stops, mean, spread, arrival, tripRisk: s.decel < MIN_SAFE_DECEL };
}

/** Textbook stopping distance (mm): reaction plus ramp, v·t + v²/(2a). */
export function stoppingDistance(hz: number, decel: number, reactionS: number): number {
  const v = speedOf(hz);
  const a = V_NOMINAL / decel;
  return v * reactionS + v ** 2 / (2 * a);
}
