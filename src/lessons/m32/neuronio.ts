/**
 * Lesson 32.2: one neuron that tells a fall from other movements, with two
 * features read from a wrist accelerometer: the peak of the acceleration (g)
 * and how long the person stays still afterwards (s). A fall has a strong
 * peak and a long stillness; running has a strong peak and no stillness;
 * sitting down has a long stillness and a weak peak; walking has neither.
 * Synthetic data in typical ranges.
 */
import { rng } from './aleatorio';

export interface Movement {
  /** Peak acceleration (g). */
  pico: number;
  /** Time still afterwards (s). */
  parado: number;
  kind: 'queda' | 'correr' | 'sentar' | 'andar';
}

export const KIND_LABEL: Record<Movement['kind'], string> = {
  queda: 'Queda',
  correr: 'Correr ou pular',
  sentar: 'Sentar no sofá',
  andar: 'Andar',
};

/** Ranges [min, max] of each feature for each movement. */
const RANGES: Record<Movement['kind'], { pico: [number, number]; parado: [number, number] }> = {
  queda: { pico: [3, 4], parado: [5, 10] },
  correr: { pico: [2, 3.2], parado: [0, 0.5] },
  sentar: { pico: [1.1, 1.5], parado: [3, 10] },
  andar: { pico: [1, 1.6], parado: [0, 2] },
};

export const AXES = { pico: [0, 4.5], parado: [0, 10] } as const;

export function movements(perKind = 10, seed = 7): Movement[] {
  const u = rng(seed);
  const out: Movement[] = [];
  for (const kind of Object.keys(RANGES) as Movement['kind'][]) {
    const r = RANGES[kind];
    for (let i = 0; i < perKind; i++)
      out.push({
        kind,
        pico: r.pico[0] + u() * (r.pico[1] - r.pico[0]),
        parado: r.parado[0] + u() * (r.parado[1] - r.parado[0]),
      });
  }
  return out;
}

export interface Neuron {
  w1: number;
  w2: number;
  b: number;
}

/** Weighted sum z = w1·pico + w2·parado + b. */
export const weightedSum = (n: Neuron, m: Pick<Movement, 'pico' | 'parado'>) =>
  n.w1 * m.pico + n.w2 * m.parado + n.b;

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const relu = (z: number) => Math.max(0, z);

/** The neuron says "queda" when its output passes 0,5, that is, when z > 0. */
export const saysFall = (n: Neuron, m: Movement) => weightedSum(n, m) > 0;

export interface Score {
  correct: number;
  total: number;
  /** Falls the neuron missed. */
  missed: number;
  /** Other movements it called a fall. */
  falseAlarms: number;
}

export function score(n: Neuron, data: Movement[]): Score {
  let correct = 0;
  let missed = 0;
  let falseAlarms = 0;
  for (const m of data) {
    const fall = m.kind === 'queda';
    const said = saysFall(n, m);
    if (said === fall) correct++;
    else if (fall) missed++;
    else falseAlarms++;
  }
  return { correct, total: data.length, missed, falseAlarms };
}

/** The neuron the lesson starts with: it only looks at the peak. */
export const START: Neuron = { w1: 1, w2: 0, b: -2.5 };
/** One answer that separates all the data. */
export const SOLUTION: Neuron = { w1: 1, w2: 0.2, b: -3.75 };
