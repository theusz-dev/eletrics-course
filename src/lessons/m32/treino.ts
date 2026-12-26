/**
 * Lesson 32.3: train a tiny network live. Two inputs (motor current and
 * vibration, both scaled to −1…1), one hidden layer with tanh and one
 * sigmoid output that says "defeito". The normal motor lives in a blob in
 * the middle; faults are around it (too much current, too much vibration,
 * too little current when the pump runs dry), so a single neuron cannot
 * separate them and a hidden layer can. Some labels are wrong on purpose
 * (an operator's mistake), which is what a large network memorizes when it
 * has few examples. Full-batch gradient descent on cross-entropy.
 */
import { gaussian, rng } from './aleatorio';

export interface Sample {
  x: number;
  y: number;
  /** 1 = fault, 0 = normal. */
  label: 0 | 1;
}

/** Probability of a wrong label. */
export const LABEL_NOISE = 0.08;

export function dataset(n: number, seed: number): Sample[] {
  const u = rng(seed);
  const out: Sample[] = [];
  for (let i = 0; i < n; i++) {
    const x = u() * 2 - 1;
    const y = u() * 2 - 1;
    // Normal: an ellipse a little off centre.
    const r = Math.hypot((x + 0.1) / 0.6, (y + 0.05) / 0.5);
    let label: 0 | 1 = r < 1 ? 0 : 1;
    if (u() < LABEL_NOISE) label = label === 1 ? 0 : 1;
    out.push({ x, y, label });
  }
  return out;
}

export interface Net {
  hidden: number;
  /** Input → hidden weights [h][2], hidden biases [h], hidden → output [h], output bias. */
  w1: number[][];
  b1: number[];
  w2: number[];
  b2: number;
  /** Weights of the single neuron when there is no hidden layer. */
  w1Direct?: [number, number];
}

export function createNet(hidden: number, seed = 3): Net {
  const g = gaussian(seed);
  const s = 1;
  return {
    hidden,
    w1: Array.from({ length: hidden }, () => [g() * s, g() * s]),
    b1: Array.from({ length: hidden }, () => g() * 0.5),
    w2: Array.from({ length: hidden }, () => g() * (1 / Math.sqrt(Math.max(hidden, 1)))),
    b2: 0,
  };
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Output in 0…1 (probability of fault). With no hidden neurons, a single neuron on the inputs. */
export function predict(net: Net, x: number, y: number): number {
  if (net.hidden === 0) {
    const w = net.w1Direct ?? [0, 0];
    return sigmoid(w[0] * x + w[1] * y + net.b2);
  }
  let z = net.b2;
  for (let h = 0; h < net.hidden; h++)
    z += net.w2[h]! * Math.tanh(net.w1[h]![0]! * x + net.w1[h]![1]! * y + net.b1[h]!);
  return sigmoid(z);
}

export function loss(net: Net, data: Sample[]): number {
  let l = 0;
  for (const s of data) {
    const p = Math.min(Math.max(predict(net, s.x, s.y), 1e-9), 1 - 1e-9);
    l -= s.label ? Math.log(p) : Math.log(1 - p);
  }
  return l / data.length;
}

export function accuracy(net: Net, data: Sample[]): number {
  let ok = 0;
  for (const s of data) if (predict(net, s.x, s.y) > 0.5 === (s.label === 1)) ok++;
  return ok / data.length;
}

/** One epoch of full-batch gradient descent. Returns a new net. */
export function epoch(net: Net, data: Sample[], rate: number): Net {
  const n = data.length;
  if (net.hidden === 0) {
    const w = net.w1Direct ?? [0, 0];
    let g0 = 0;
    let g1 = 0;
    let gb = 0;
    for (const s of data) {
      const e = sigmoid(w[0] * s.x + w[1] * s.y + net.b2) - s.label;
      g0 += e * s.x;
      g1 += e * s.y;
      gb += e;
    }
    return {
      ...net,
      w1Direct: [w[0] - (rate * g0) / n, w[1] - (rate * g1) / n],
      b2: net.b2 - (rate * gb) / n,
    };
  }
  const H = net.hidden;
  const gw1 = Array.from({ length: H }, () => [0, 0]);
  const gb1 = new Array<number>(H).fill(0);
  const gw2 = new Array<number>(H).fill(0);
  let gb2 = 0;
  const a = new Array<number>(H);
  for (const s of data) {
    let z = net.b2;
    for (let h = 0; h < H; h++) {
      a[h] = Math.tanh(net.w1[h]![0]! * s.x + net.w1[h]![1]! * s.y + net.b1[h]!);
      z += net.w2[h]! * a[h]!;
    }
    const e = sigmoid(z) - s.label;
    gb2 += e;
    for (let h = 0; h < H; h++) {
      gw2[h]! += e * a[h]!;
      const d = e * net.w2[h]! * (1 - a[h]! * a[h]!);
      gw1[h]![0]! += d * s.x;
      gw1[h]![1]! += d * s.y;
      gb1[h]! += d;
    }
  }
  const k = rate / n;
  return {
    hidden: H,
    w1: net.w1.map((w, h) => [w[0]! - k * gw1[h]![0]!, w[1]! - k * gw1[h]![1]!]),
    b1: net.b1.map((b, h) => b - k * gb1[h]!),
    w2: net.w2.map((w, h) => w - k * gw2[h]!),
    b2: net.b2 - k * gb2,
  };
}

export const train = (net: Net, data: Sample[], rate: number, epochs: number) => {
  let out = net;
  for (let i = 0; i < epochs; i++) out = epoch(out, data, rate);
  return out;
};

/** Number of weights and biases. */
export const parameterCount = (hidden: number) => (hidden === 0 ? 3 : hidden * 4 + 1);

/** The fixed test set: examples the network never trains on. */
export const TEST = dataset(200, 99);
