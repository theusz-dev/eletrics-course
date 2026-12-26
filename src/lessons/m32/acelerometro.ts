/**
 * Lessons 32.4 and 32.5: a three-axis accelerometer on a wand (or on the
 * wrist), the window of samples the microcontroller collects, the features
 * it computes from the window and a nearest-centroid classifier trained on
 * examples. Values in g (9,8 m/s²); at rest the z axis reads +1 g, gravity.
 */
import { gaussian, rng } from './aleatorio';

export type GestureId = 'parado' | 'sacudir' | 'circulo' | 'subir';

export interface Gesture {
  id: GestureId;
  label: string;
  /** Main frequency of the movement (Hz). */
  frequency: number;
  /** Acceleration on each axis at time t (s), for a given size and frequency factor and phase. */
  signal: (t: number, size: number, freq: number, phase: number) => [number, number, number];
}

const TAU = 2 * Math.PI;

export const GESTURES: Gesture[] = [
  {
    id: 'parado',
    label: 'Parado na mesa',
    frequency: 0,
    signal: () => [0, 0, 1],
  },
  {
    id: 'sacudir',
    label: 'Sacudir',
    frequency: 5,
    signal: (t, a, f, ph) => [
      1.5 * a * Math.sin(TAU * f * t + ph),
      0.15 * a * Math.sin(TAU * f * t + ph),
      1,
    ],
  },
  {
    id: 'circulo',
    label: 'Desenhar um círculo',
    frequency: 1,
    signal: (t, a, f, ph) => [
      0.8 * a * Math.sin(TAU * f * t + ph),
      0.8 * a * Math.cos(TAU * f * t + ph),
      1,
    ],
  },
  {
    id: 'subir',
    label: 'Subir e descer',
    frequency: 0.75,
    signal: (t, a, f, ph) => [0, 0, 1 + 0.7 * a * Math.sin(TAU * f * t + ph)],
  },
];

export const findGesture = (id: GestureId) => GESTURES.find((g) => g.id === id)!;

export const VARIATION = { pouca: 0.08, media: 0.2, muita: 0.6 } as const;
export type Variation = keyof typeof VARIATION;

export interface Take {
  /** Sample times (s) and the three axes. */
  t: number[];
  axes: [number[], number[], number[]];
}

export interface TakeOptions {
  fs: number;
  window: number;
  variation?: number;
  /** Sensor mounted turned 90° about y: x reads what z read, z reads −x. */
  rotated?: boolean;
  /** Noise of the sensor (g, RMS). */
  noise?: number;
  seed?: number;
}

/** One person doing the gesture once, sampled by the microcontroller. */
export function take(g: Gesture, o: TakeOptions): Take {
  const u = rng(o.seed ?? 1);
  const n = gaussian((o.seed ?? 1) * 7 + 3);
  const v = o.variation ?? 0;
  const size = 1 + v * (u() * 2 - 1);
  const freq = g.frequency * (1 + v * (u() * 2 - 1));
  const phase = u() * TAU;
  const noise = o.noise ?? 0.03;
  const count = Math.round(o.fs * o.window);
  const t: number[] = [];
  const axes: [number[], number[], number[]] = [[], [], []];
  for (let k = 0; k < count; k++) {
    const tk = k / o.fs;
    const [sx, y, sz] = g.signal(tk, size, freq, phase);
    const [x, z] = o.rotated ? [sz, -sx] : [sx, sz];
    t.push(tk);
    axes[0].push(x + noise * n());
    axes[1].push(y + noise * n());
    axes[2].push(z + noise * n());
  }
  return { t, axes };
}

export interface AxisFeatures {
  mean: number;
  /** RMS around the mean: how much the axis moves. */
  rms: number;
  /** Frequency from the zero crossings around the mean; 0 when the axis barely moves. */
  freq: number;
}

/** The axis counts as moving above this RMS (g). */
export const MOVING = 0.1;

export function axisFeatures(v: number[], fs: number): AxisFeatures {
  const n = v.length;
  const mean = v.reduce((a, b) => a + b, 0) / n;
  const rms = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  let crossings = 0;
  for (let k = 1; k < n; k++) if ((v[k - 1]! - mean) * (v[k]! - mean) < 0) crossings++;
  const freq = rms > MOVING ? crossings / 2 / (n / fs) : 0;
  return { mean, rms, freq };
}

export const features = (tk: Take, fs: number) => tk.axes.map((a) => axisFeatures(a, fs));

/** Feature vector: mean, RMS and frequency of x, y and z. */
export const vector = (f: AxisFeatures[]) => f.flatMap((a) => [a.mean, a.rms, a.freq]);

/** Frequency the samples show when a sine of frequency f is sampled at fs (aliasing). */
export const apparentFrequency = (f: number, fs: number) => Math.abs(f - fs * Math.round(f / fs));

/** Numbers and bytes (int16) of one window. */
export const windowSize = (fs: number, window: number) => {
  const values = Math.round(fs * window) * 3;
  return { values, bytes: values * 2 };
};

export interface Classifier {
  centroids: Record<GestureId, number[]>;
  scale: number[];
}

/** The training recipe: 30 takes per gesture, 50 Hz, 2 s windows, sensor mounted straight. */
export const TRAINING = { fs: 50, window: 2, perGesture: 30, variation: VARIATION.media };

export function trainClassifier(): Classifier {
  const rows: { id: GestureId; v: number[] }[] = [];
  for (const g of GESTURES)
    for (let i = 0; i < TRAINING.perGesture; i++) {
      const tk = take(g, {
        fs: TRAINING.fs,
        window: TRAINING.window,
        variation: TRAINING.variation,
        seed: 1000 + i * 17 + g.frequency * 3,
      });
      rows.push({ id: g.id, v: vector(features(tk, TRAINING.fs)) });
    }
  const dims = rows[0]!.v.length;
  const scale = Array.from({ length: dims }, (_, d) => {
    const vals = rows.map((r) => r.v[d]!);
    const m = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length);
    return Math.max(sd, 0.05);
  });
  const centroids = {} as Record<GestureId, number[]>;
  for (const g of GESTURES) {
    const mine = rows.filter((r) => r.id === g.id);
    centroids[g.id] = Array.from(
      { length: dims },
      (_, d) => mine.reduce((a, r) => a + r.v[d]!, 0) / mine.length,
    );
  }
  return { centroids, scale };
}

/** Probability of each gesture: softmax of minus the scaled distance to each centroid. */
export function classify(c: Classifier, v: number[]): Record<GestureId, number> {
  const d = GESTURES.map((g) =>
    Math.sqrt(v.reduce((a, x, i) => a + ((x - c.centroids[g.id][i]!) / c.scale[i]!) ** 2, 0)),
  );
  const e = d.map((x) => Math.exp(-x));
  const sum = e.reduce((a, b) => a + b, 0) || 1;
  const out = {} as Record<GestureId, number>;
  GESTURES.forEach((g, i) => (out[g.id] = e[i]! / sum));
  return out;
}

export const best = (p: Record<GestureId, number>) =>
  (Object.entries(p) as [GestureId, number][]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];

/** Confusion matrix [true][predicted] over `trials` takes of each gesture. */
export function confusion(
  c: Classifier,
  o: { fs: number; variation: number; rotated?: boolean; trials?: number },
): number[][] {
  const trials = o.trials ?? 20;
  return GESTURES.map((g, gi) => {
    const row = new Array<number>(GESTURES.length).fill(0);
    for (let i = 0; i < trials; i++) {
      const tk = take(g, {
        fs: o.fs,
        window: TRAINING.window,
        variation: o.variation,
        rotated: o.rotated,
        seed: 50_000 + gi * 997 + i * 31,
      });
      const p = best(classify(c, vector(features(tk, o.fs))));
      row[GESTURES.findIndex((x) => x.id === p)]!++;
    }
    return row;
  });
}

export const matrixAccuracy = (m: number[][]) => {
  const total = m.flat().reduce((a, b) => a + b, 0);
  return m.reduce((a, row, i) => a + row[i]!, 0) / total;
};
