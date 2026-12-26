/**
 * Lesson 32.9: anomaly detection on a motor. A 4-pole motor at 60 Hz turns
 * at about 1.750 rpm, 29,2 Hz. An accelerometer on the housing gives a
 * spectrum up to 500 Hz; each fault has a signature: unbalance raises the
 * line at 1× the rotation, misalignment the 2× (and 3×), looseness a comb of
 * harmonics, a worn outer race the bearing frequency (about 3,6× for a
 * common bearing) with sidebands and a hump up high. The detector learned
 * only the normal motor: it measures how far the energy of each band is
 * from what it saw, in standard deviations, and the score is the RMS of
 * those distances. Typical, simplified signatures.
 */
import { gaussian, rng } from './aleatorio';

export const F_MAX = 500;
export const BINS = 250;
/** Bands of the detector (Hz). */
export const BAND_EDGES = [0, 20, 40, 75, 100, 150, 250, 350, 500];

export type ConditionId = 'normal' | 'desbalanceamento' | 'desalinhamento' | 'folga' | 'rolamento';

export const CONDITIONS: { id: ConditionId; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'desbalanceamento', label: 'Desbalanceamento' },
  { id: 'desalinhamento', label: 'Desalinhamento' },
  { id: 'folga', label: 'Folga na base' },
  { id: 'rolamento', label: 'Rolamento gasto' },
];

/** Rotation frequency (Hz) of a 4-pole motor with 2,8 % slip. */
export const rotation = (supplyHz: number) => (supplyHz / 2) * (1 - 0.028);

export interface SpectrumOptions {
  condition: ConditionId;
  /** 0 to 1. */
  severity: number;
  /** Frequency the inverter (or the mains) feeds the motor (Hz). */
  supplyHz: number;
  seed: number;
}

const line = (f: number, f0: number, width = 1.2) => Math.exp(-((f - f0) ** 2) / (2 * width ** 2));

/** Amplitude (g) of each bin, 2 Hz apart. */
export function spectrum(o: SpectrumOptions): { f: number[]; a: number[] } {
  const g = gaussian(o.seed);
  const u = rng(o.seed + 5);
  const fr = rotation(o.supplyHz);
  // A severity of 1 is a machine that should already be stopped.
  const s = 0.3 * o.severity;
  const jitter = () => 1 + 0.12 * (u() * 2 - 1);
  const lines: [number, number][] = [
    [fr, 0.05 * jitter()],
    [2 * fr, 0.02 * jitter()],
    [2 * o.supplyHz, 0.015 * jitter()],
  ];
  let hump = 0;
  switch (o.condition) {
    case 'desbalanceamento':
      lines.push([fr, 0.3 * s]);
      break;
    case 'desalinhamento':
      lines.push([2 * fr, 0.22 * s], [3 * fr, 0.08 * s]);
      break;
    case 'folga':
      for (let k = 1; k <= 10; k++) lines.push([k * fr, 0.06 * s], [(k - 0.5) * fr, 0.025 * s]);
      break;
    case 'rolamento': {
      const bpfo = 3.58 * fr;
      for (let k = 1; k <= 3; k++)
        lines.push(
          [k * bpfo, (0.12 * s) / k],
          [k * bpfo - fr, 0.04 * s],
          [k * bpfo + fr, 0.04 * s],
        );
      hump = 0.05 * s;
      break;
    }
    default:
      break;
  }
  const f: number[] = [];
  const a: number[] = [];
  for (let i = 0; i < BINS; i++) {
    const fi = (i + 0.5) * (F_MAX / BINS);
    let v = 0.004 * (1 + 0.3 * Math.abs(g()));
    for (const [f0, amp] of lines) v += amp * line(fi, f0);
    v += hump * Math.exp(-((fi - 400) ** 2) / (2 * 40 ** 2)) * (0.6 + 0.4 * Math.abs(g()));
    f.push(fi);
    a.push(v);
  }
  return { f, a };
}

/** RMS energy of each band. */
export function bandEnergies(sp: { f: number[]; a: number[] }): number[] {
  return BAND_EDGES.slice(0, -1).map((lo, k) => {
    const hi = BAND_EDGES[k + 1]!;
    let s = 0;
    for (let i = 0; i < sp.f.length; i++) if (sp.f[i]! >= lo && sp.f[i]! < hi) s += sp.a[i]! ** 2;
    return Math.sqrt(s);
  });
}

export interface Detector {
  mean: number[];
  sd: number[];
}

/** Learns the normal motor at 60 Hz: 40 spectra. */
export function trainDetector(supplyHz: number[] = [60]): Detector {
  const rows: number[][] = [];
  for (const hz of supplyHz)
    for (let i = 0; i < 40; i++)
      rows.push(
        bandEnergies(spectrum({ condition: 'normal', severity: 0, supplyHz: hz, seed: 300 + i })),
      );
  const n = rows.length;
  const mean = rows[0]!.map((_, k) => rows.reduce((a, r) => a + r[k]!, 0) / n);
  const sd = rows[0]!.map((_, k) =>
    Math.max(Math.sqrt(rows.reduce((a, r) => a + (r[k]! - mean[k]!) ** 2, 0) / n), 1e-3),
  );
  return { mean, sd };
}

/** Distance from normal: RMS of the z-scores of the bands. */
export function anomalyScore(d: Detector, bands: number[]): number {
  return Math.sqrt(
    bands.reduce((a, b, k) => a + ((b - d.mean[k]!) / d.sd[k]!) ** 2, 0) / bands.length,
  );
}

export const ATTENTION = 3;
export const ALARM = 6;

export const verdict = (score: number) =>
  score >= ALARM ? 'alarme' : score >= ATTENTION ? 'atencao' : 'normal';
