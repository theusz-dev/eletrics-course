/**
 * Lesson 43.2: a device that loses its access point. Compares a fixed retry
 * every second with exponential backoff plus jitter, for one device (radio
 * time, time to reconnect, readings kept or lost) and for a fleet (how many
 * devices hit the network in the same second when it comes back).
 */

export type Strategy = 'fixo' | 'exponencial';

export interface WifiScenario {
  outageS: number;
  strategy: Strategy;
  queueCap: number;
  fleet: number;
}

export interface WifiResult {
  attempts: number;
  radioS: number;
  reconnectDelayS: number;
  readings: number;
  kept: number;
  lost: number;
  peakPerSecond: number;
}

/** Outage starts here; the simulation runs a margin after it. */
export const OUTAGE_START_S = 60;
export const READING_EVERY_S = 10;
export const ATTEMPT_S = 1.5;
export const BACKOFF_MAX_S = 60;

/** Deterministic PRNG, so the lesson numbers never change between runs. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Times (s) of each reconnection attempt of one device. */
export function attemptTimes(s: WifiScenario, seed: number): number[] {
  const rnd = mulberry32(seed);
  const end = OUTAGE_START_S + s.outageS;
  const times: number[] = [];
  let t = OUTAGE_START_S + (s.strategy === 'fixo' ? 0 : rnd() * 1);
  let wait = 1;
  for (;;) {
    times.push(t);
    if (t >= end) break;
    if (s.strategy === 'fixo') t += 1;
    else {
      wait = Math.min(BACKOFF_MAX_S, wait * 2);
      t += wait * (0.5 + rnd()); // full jitter between 50 % and 150 %
    }
  }
  return times;
}

export function simulateWifi(s: WifiScenario): WifiResult {
  const times = attemptTimes(s, 1);
  const end = OUTAGE_START_S + s.outageS;
  const reconnectAt = times[times.length - 1]!;
  const offlineS = reconnectAt - OUTAGE_START_S;
  const readings = Math.floor(offlineS / READING_EVERY_S);
  const kept = Math.min(readings, s.queueCap);
  // fleet: count attempts per whole second in the first minute after the return
  const perSecond = new Map<number, number>();
  for (let d = 0; d < s.fleet; d++) {
    const ts = attemptTimes(s, d + 1);
    const back = ts[ts.length - 1]!;
    const k = Math.floor(back);
    perSecond.set(k, (perSecond.get(k) ?? 0) + 1);
  }
  return {
    attempts: times.length,
    radioS: times.length * ATTEMPT_S,
    reconnectDelayS: Math.round((reconnectAt - end) * 10) / 10,
    readings,
    kept,
    lost: readings - kept,
    peakPerSecond: Math.max(...perSecond.values()),
  };
}
