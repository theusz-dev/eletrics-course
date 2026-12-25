/**
 * Lesson 28.9: digital modulation as points in a constellation. Each symbol
 * is one point (amplitude and phase); noise scatters the received points and
 * a point that lands nearer another one is a symbol error. Average symbol
 * energy is 1, so the noise is set straight by the signal-to-noise ratio.
 */

export const SCHEMES = [
  { id: 'bpsk', label: 'BPSK', bits: 1 },
  { id: 'qpsk', label: 'QPSK', bits: 2 },
  { id: '16qam', label: '16-QAM', bits: 4 },
  { id: '64qam', label: '64-QAM', bits: 6 },
] as const;

export type SchemeId = (typeof SCHEMES)[number]['id'];

/** Ideal points [I, Q] of a scheme, with average energy 1. */
export function constellation(id: SchemeId): [number, number][] {
  if (id === 'bpsk')
    return [
      [-1, 0],
      [1, 0],
    ];
  const side = id === 'qpsk' ? 2 : id === '16qam' ? 4 : 8;
  const levels = Array.from({ length: side }, (_, k) => 2 * k - (side - 1));
  // Mean of I² + Q² over the square grid.
  const energy = (2 * (side * side - 1)) / 3;
  const s = 1 / Math.sqrt(energy);
  const pts: [number, number][] = [];
  for (const i of levels) for (const q of levels) pts.push([i * s, q * s]);
  return pts;
}

/** Small deterministic generator (mulberry32), so the picture is stable. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number): number {
  const u = Math.max(r(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

export interface Received {
  sent: number;
  at: [number, number];
  decided: number;
}

/** `n` random symbols through noise at `snrDb`, each decided as the nearest point. */
export function receive(id: SchemeId, snrDb: number, n: number, seed = 1): Received[] {
  const pts = constellation(id);
  const r = rng(seed);
  // Noise power per dimension, with symbol energy 1.
  const sigma = Math.sqrt(1 / (2 * Math.pow(10, snrDb / 10)));
  const out: Received[] = [];
  for (let k = 0; k < n; k++) {
    const sent = Math.floor(r() * pts.length);
    const [i, q] = pts[sent]!;
    const at: [number, number] = [i + sigma * gauss(r), q + sigma * gauss(r)];
    let decided = 0;
    let best = Infinity;
    pts.forEach(([pi, pq], j) => {
      const d = (pi - at[0]) ** 2 + (pq - at[1]) ** 2;
      if (d < best) {
        best = d;
        decided = j;
      }
    });
    out.push({ sent, at, decided });
  }
  return out;
}

export const errorRate = (list: Received[]) =>
  list.filter((x) => x.sent !== x.decided).length / Math.max(list.length, 1);

/** Gaussian tail Q(x), by the complementary error function. */
export function qfunc(x: number): number {
  // Abramowitz and Stegun 7.1.26 for erfc, good to 1,5e-7.
  const z = x / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * Math.abs(z));
  const y =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erfc = y * Math.exp(-z * z);
  return z >= 0 ? erfc / 2 : 1 - erfc / 2;
}

/** Theoretical symbol error rate at `snrDb` (symbol energy over noise). */
export function symbolErrorRate(id: SchemeId, snrDb: number): number {
  const snr = Math.pow(10, snrDb / 10);
  if (id === 'bpsk') return qfunc(Math.sqrt(2 * snr));
  const m = id === 'qpsk' ? 4 : id === '16qam' ? 16 : 64;
  const p = 2 * (1 - 1 / Math.sqrt(m)) * qfunc(Math.sqrt((3 * snr) / (m - 1)));
  return 1 - (1 - p) ** 2;
}

/**
 * Useful bit rate of a 6 MHz ISDB-Tb channel, simplified: about 4 million
 * useful symbols per second once pilots and guard time are out, and a 3/4
 * error-correcting code. With 64-QAM it gives the typical 18 Mbit/s.
 */
export const SYMBOLS_PER_S = 4e6;
export const CODE_RATE = 0.75;
export const channelBitRate = (bits: number) => SYMBOLS_PER_S * bits * CODE_RATE;
