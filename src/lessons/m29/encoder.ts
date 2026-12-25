/*
 * Lesson 29.4: an incremental encoder on a conveyor roller, counted by the
 * program (once per scan) or by the high-speed counter of the PLC. Pure and
 * deterministic: the scan time wanders ±10 % with a fixed pseudo-random
 * sequence, as a real scan does.
 */

/** Roller under the belt: Ø 63,66 mm, so one turn is 200 mm of belt. */
export const ROLLER_MM = 200;

/** Typical limit of a high-speed counter input of a compact PLC. */
export const HSC_MAX_HZ = 100_000;

export interface EncoderSetup {
  /** Belt speed (m/s). */
  speed: number;
  /** Pulses per revolution of channel A. */
  ppr: number;
  /** Average scan time (ms). */
  scanMs: number;
}

/** Shaft speed (rpm) and pulse frequency of channel A (Hz). */
export function pulseRate(s: EncoderSetup) {
  const rps = (s.speed * 1000) / ROLLER_MM;
  return { rpm: rps * 60, hz: rps * s.ppr };
}

/** Level of channel A at time t (s); B is the same wave a quarter period later. */
export function channelA(t: number, hz: number): boolean {
  return hz > 0 && (t * hz) % 1 < 0.5;
}

export function channelB(t: number, hz: number): boolean {
  return hz > 0 && (t * hz + 0.75) % 1 < 0.5;
}

function lcg(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}

/**
 * Rising edges of A the program sees when it reads the input once per scan,
 * during `seconds`. A pulse that starts and ends between two reads is lost.
 */
export function countByScan(s: EncoderSetup, seconds = 1): number {
  const { hz } = pulseRate(s);
  const random = lcg(29);
  let t = 0.37 * (s.scanMs / 1000);
  let last = channelA(t, hz);
  let count = 0;
  while (t < seconds) {
    t += (s.scanMs / 1000) * (0.9 + 0.2 * random());
    const now = channelA(t, hz);
    if (now && !last) count++;
    last = now;
  }
  return count;
}

/** Rising edges of A that really happened in `seconds`. */
export function truePulses(s: EncoderSetup, seconds = 1): number {
  return Math.floor(pulseRate(s).hz * seconds);
}

/** What the high-speed counter reads, or `undefined` above its frequency. */
export function countByHsc(s: EncoderSetup, seconds = 1): number | undefined {
  return pulseRate(s).hz > HSC_MAX_HZ ? undefined : truePulses(s, seconds);
}

/** Belt travel (mm) the program computes from a count. */
export const travelMm = (count: number, ppr: number) => (count / ppr) * ROLLER_MM;

/**
 * The fastest pulse train the program can follow: each high and each low
 * must last at least one (longest) scan, so f < 1 / (2 · 1,1 · scan).
 */
export const maxScanHz = (scanMs: number) => 1 / (2 * 1.1 * (scanMs / 1000));
