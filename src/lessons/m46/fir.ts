/**
 * Lessons 46.7 and 46.9: a Q15 FIR filter in the forms the firmware goes
 * through while being optimized, each one computed for real (so the outputs
 * can be compared) and with an estimated Cortex-M4 cycle cost per sample.
 */
import { mulberry32 } from '../m43/wifi';

export const sat16 = (x: number) => Math.max(-32768, Math.min(32767, x));
const wrap16 = (x: number) => ((x & 0xffff) << 16) >> 16;
const wrap32 = (x: number) => x | 0;

export interface FirOptions {
  /** Accumulate in 32 bits (SMLAD) instead of 64 (SMLALD). */
  acc32: boolean;
  /** Skip the final saturation and just keep the low 16 bits. */
  noSaturation: boolean;
  /** Unroll by 4 without handling the taps left over. */
  unrollNoTail: boolean;
}

export const SAFE: FirOptions = { acc32: false, noSaturation: false, unrollNoTail: false };

/** One output sample: sum of h[k] * x[n-k], in Q30, shifted back to Q15. */
export function firSample(
  h: readonly number[],
  x: readonly number[],
  n: number,
  o: FirOptions = SAFE,
): number {
  const taps = o.unrollNoTail ? h.length - (h.length % 4) : h.length;
  let acc = 0;
  for (let k = 0; k < taps; k++) {
    const xi = n - k >= 0 ? x[n - k]! : 0;
    acc += h[k]! * xi;
    if (o.acc32) acc = wrap32(acc);
  }
  const y = Math.round(acc / 32768); // Q30 to Q15 with rounding
  return o.noSaturation ? wrap16(y) : sat16(y);
}

export function firBlock(
  h: readonly number[],
  x: readonly number[],
  o: FirOptions = SAFE,
): number[] {
  return x.map((_, n) => firSample(h, x, n, o));
}

/** A low-pass filter in Q15 whose coefficients add up to almost 1.0. */
export function lowPass(taps: number): number[] {
  const raw = Array.from({ length: taps }, (_, k) => {
    const m = k - (taps - 1) / 2;
    const sinc = m === 0 ? 1 : Math.sin(Math.PI * 0.25 * m) / (Math.PI * 0.25 * m);
    const hamming = 0.54 - 0.46 * Math.cos((2 * Math.PI * k) / (taps - 1));
    return sinc * hamming;
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => Math.round((v / sum) * 32767 * 0.98));
}

export type FilterKind = 'passa-baixas' | 'reforco';

export const FILTERS: Record<FilterKind, string> = {
  'passa-baixas': 'Passa-baixas, ganho 1',
  reforco: 'Passa-baixas com ganho 4 (amplifica o sinal)',
};

export function coefficients(kind: FilterKind, taps: number): number[] {
  const h = lowPass(taps);
  return kind === 'reforco' ? h.map((v) => sat16(v * 4)) : h;
}

/** Worst-case accumulator magnitude relative to the int32 limit. */
export function worstAccumulator(h: readonly number[]): number {
  return (h.reduce((a, b) => a + Math.abs(b), 0) * 32768) / 2 ** 31;
}

/** Test signals: random ones and the worst case for overflow. */
export function testSignals(h: readonly number[], count = 50, len = 96): number[][] {
  const taps = h.length;
  const rnd = mulberry32(2027);
  const out: number[][] = [];
  for (let i = 0; i < count; i++)
    out.push(Array.from({ length: len }, () => Math.round((rnd() * 2 - 1) * 32767)));
  // worst case: each input has the sign of the coefficient it meets, at full scale
  out.push(Array.from({ length: len }, (_, n) => (h[(len - 1 - n) % taps]! >= 0 ? 32767 : -32768)));
  out.push(Array.from({ length: len }, () => 32767));
  return out;
}

export interface Equivalence {
  ok: boolean;
  signals: number;
  mismatches: number;
  first?: { signal: number; sample: number; got: number; want: number };
}

export function compare(kind: FilterKind, taps: number, o: FirOptions): Equivalence {
  const h = coefficients(kind, taps);
  const sigs = testSignals(h);
  let mismatches = 0;
  let first: Equivalence['first'];
  sigs.forEach((x, si) => {
    const ref = firBlock(h, x, SAFE);
    const got = firBlock(h, x, o);
    got.forEach((v, n) => {
      if (v !== ref[n]) {
        mismatches++;
        first ??= { signal: si, sample: n, got: v, want: ref[n]! };
      }
    });
  });
  return { ok: mismatches === 0, signals: sigs.length, mismatches, first };
}

export type Version = 'o0' | 'o2' | 'desenrolado' | 'simd';

export const VERSIONS: readonly {
  id: Version;
  name: string;
  perTap: number;
  perSample: number;
  how: string;
}[] = [
  {
    id: 'o0',
    name: 'C compilado com -O0',
    perTap: 14,
    perSample: 30,
    how: 'Cada variável vai e volta da pilha a cada passo do laço.',
  },
  {
    id: 'o2',
    name: 'C compilado com -O2',
    perTap: 6,
    perSample: 16,
    how: 'Variáveis em registradores; ldrsh, ldrsh, smlabb e o desvio do laço.',
  },
  {
    id: 'desenrolado',
    name: 'Laço desenrolado por 4',
    perTap: 4,
    perSample: 18,
    how: 'Quatro produtos por volta: o custo do desvio se divide por quatro.',
  },
  {
    id: 'simd',
    name: 'SIMD: smlald com dois produtos por instrução',
    perTap: 1.75,
    perSample: 20,
    how: 'Uma leitura de 32 bits traz duas amostras, e uma instrução faz duas multiplicações com acumulação em 64 bits.',
  },
];

export function cyclesPerSample(v: Version, taps: number): number {
  const x = VERSIONS.find((y) => y.id === v)!;
  return Math.round(x.perSample + x.perTap * taps);
}

/** CPU share to filter a stream at fs (Hz) on a core at mhz. */
export function cpuShare(cycles: number, fs: number, mhz: number): number {
  return (cycles * fs) / (mhz * 1e6);
}
