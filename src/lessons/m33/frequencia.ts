/**
 * Lessons 33.6 and 33.9: the frequency of a whole grid after a large power
 * plant trips. One-area model, per unit of the grid's load:
 *
 *   2H · d(Δf)/dt = ΔPm + ΔPsec + ΔPffr − ΔPloss − D·Δf + ΔPshed
 *
 * - H: inertia constant of the spinning machines (s), shrunk by the share of
 *   wind and solar, whose converters add no inertia on their own;
 * - ΔPm: primary control of the governors (droop R), with a first-order lag
 *   Tg and capped by the primary reserve;
 * - ΔPsec: secondary control (AGC), an integral that brings f back to 60 Hz;
 * - ΔPffr: fast frequency response of the converters ("synthetic inertia"),
 *   proportional to Δf with a short lag;
 * - D: loads that draw less when the frequency falls (motors);
 * - ΔPshed: under-frequency load shedding stages.
 *
 * Values are typical, as the lessons say; the shedding stages follow a
 * typical study, not the official settings. Tested in m33.test.ts.
 */

export const F0 = 60;

export interface GridParams {
  /** Grid load (MW). */
  load: number;
  /** Power lost when the plant trips (MW). */
  loss: number;
  /** Inertia constant of the synchronous machines alone (s). */
  h: number;
  /** Share of the generation that comes through converters (wind and solar), 0 to 1. */
  converterShare: number;
  /** Droop of the governors (pu), 0,05 = 5 %. */
  droop: number;
  /** Governor and turbine lag (s). */
  tg: number;
  /** Primary reserve as a share of the load. */
  reserve: number;
  /** Secondary control (AGC) on. */
  agc: boolean;
  /** Fast frequency response of the converters on. */
  ffr: boolean;
  /** Load damping (pu of power per pu of frequency). */
  damping: number;
  /** Seconds to simulate. */
  duration: number;
}

export const DEFAULT_GRID: GridParams = {
  load: 80_000,
  loss: 3_000,
  h: 4,
  converterShare: 0,
  droop: 0.05,
  tg: 4,
  reserve: 0.05,
  agc: true,
  ffr: false,
  damping: 1,
  duration: 120,
};

/** Frequency of each shedding stage (Hz) and the share of the load it cuts. */
export const SHED_STAGES = [58.5, 58.2, 57.9, 57.7, 57.5];
export const SHED_SHARE = 0.07;

export interface FrequencyRun {
  /** Time (s) and frequency (Hz), one point every `step` seconds. */
  t: number[];
  f: number[];
  /** Lowest frequency and when it happened. */
  nadir: number;
  nadirTime: number;
  /** Rate of change of frequency right after the trip (Hz/s, negative = falling). */
  rocof: number;
  /** Frequency at the end of the run. */
  final: number;
  /** Shedding stages that acted. */
  shed: number;
  /** Effective inertia constant (s). */
  hEff: number;
}

const DT = 0.005;
const SAMPLE = 0.1;
const AGC_GAIN = 0.002;
const FFR_GAIN = 20;
const FFR_LAG = 0.3;
const FFR_CAP = 0.03;

export function hEffective(p: Pick<GridParams, 'h' | 'converterShare'>): number {
  return p.h * (1 - p.converterShare);
}

export function simulateFrequency(input: Partial<GridParams> = {}): FrequencyRun {
  const p = { ...DEFAULT_GRID, ...input };
  const hEff = Math.max(hEffective(p), 0.3);
  const loss = p.loss / p.load;
  // The primary reserve sits on the synchronous plants.
  const reserve = p.reserve * (1 - p.converterShare);
  let df = 0;
  let pm = 0;
  let psec = 0;
  let pffr = 0;
  let shed = 0;
  let nadir = F0;
  let nadirTime = 0;
  const t: number[] = [0];
  const f: number[] = [F0];
  const steps = Math.round(p.duration / DT);
  const every = Math.round(SAMPLE / DT);
  let rocof = 0;
  for (let k = 1; k <= steps; k++) {
    const target = Math.min(Math.max(-df / p.droop, -reserve), reserve);
    pm += ((target - pm) * DT) / p.tg;
    if (p.agc) psec -= AGC_GAIN * df * DT * 60;
    psec = Math.min(Math.max(psec, -loss), loss);
    if (p.ffr) {
      const want = Math.min(Math.max(-FFR_GAIN * df, 0), FFR_CAP * p.converterShare);
      pffr += ((want - pffr) * DT) / FFR_LAG;
    }
    const accel = (pm + psec + pffr - loss + shed - p.damping * df) / (2 * hEff);
    if (k === 1) rocof = accel * F0;
    df += accel * DT;
    const hz = F0 * (1 + df);
    while (
      shed / SHED_SHARE < SHED_STAGES.length &&
      hz < SHED_STAGES[Math.round(shed / SHED_SHARE)]!
    )
      shed += SHED_SHARE;
    if (hz < nadir) {
      nadir = hz;
      nadirTime = k * DT;
    }
    if (k % every === 0) {
      t.push(k * DT);
      f.push(hz);
    }
  }
  return {
    t,
    f,
    nadir,
    nadirTime,
    rocof,
    final: f[f.length - 1]!,
    shed: Math.round(shed / SHED_SHARE),
    hEff,
  };
}

/** Steady deviation with primary control only (Hz): Δf = −ΔP / (1/R + D). */
export function droopDeviation(loss: number, load: number, droop = 0.05, damping = 1): number {
  return (-(loss / load) / (1 / droop + damping)) * F0;
}

/** Initial rate of change (Hz/s): ΔP·f₀ / (2H). */
export function initialRocof(loss: number, load: number, h: number): number {
  return (-(loss / load) * F0) / (2 * h);
}
