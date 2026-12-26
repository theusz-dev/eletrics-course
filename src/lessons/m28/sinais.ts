/**
 * Module 28: the signal maths shared by the radio lessons. Pure functions,
 * checked in ./m28.test.ts, drawn by the widgets.
 */

const TAU = 2 * Math.PI;

/** Speed of light (m/s). */
export const C = 299_792_458;

/** Wavelength (m) of a frequency (Hz). */
export const wavelength = (f: number) => C / f;

// ---------------------------------------------------------------- AM

/** AM signal: carrier of amplitude `a`, modulated by a tone with index `m`. */
export function amSample(t: number, m: number, fa: number, fc: number, a = 1): number {
  return a * (1 + m * Math.sin(TAU * fa * t)) * Math.sin(TAU * fc * t);
}

/** Spectrum lines (Hz, peak amplitude) of a tone-modulated AM carrier. */
export function amSpectrum(m: number, fa: number, fc: number, a = 1): [number, number][] {
  return [
    [fc - fa, (a * m) / 2],
    [fc, a],
    [fc + fa, (a * m) / 2],
  ];
}

/** Share of the transmitted power that goes into the two sidebands. */
export const amSidebandShare = (m: number) => (m * m) / (2 + m * m);

/** Total power (W) of an AM transmitter whose carrier alone is `pc` watts. */
export const amTotalPower = (pc: number, m: number) => pc * (1 + (m * m) / 2);

/** Occupied bandwidth (Hz) of AM: twice the highest audio frequency. */
export const amBandwidth = (fmax: number) => 2 * fmax;

/**
 * What an envelope detector gives back, over one audio cycle, compared with
 * the original tone: the distortion (0 to 1, the fraction of the output that
 * is not the tone). Above m = 1 the envelope folds at zero and the detector
 * clips it.
 */
export function envelopeDistortion(m: number, n = 512): number {
  // Detector output: |1 + m·sin|, sampled over one cycle.
  let a1 = 0;
  let b1 = 0;
  let mean = 0;
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    const ph = (TAU * k) / n;
    const v = Math.abs(1 + m * Math.sin(ph));
    out.push(v);
    mean += v / n;
    a1 += (2 / n) * v * Math.sin(ph);
    b1 += (2 / n) * v * Math.cos(ph);
  }
  let total = 0;
  for (const v of out) total += (v - mean) ** 2 / n;
  const fundamental = (a1 * a1 + b1 * b1) / 2;
  if (total <= 0) return 0;
  return Math.sqrt(Math.max(0, total - fundamental) / total);
}

// ---------------------------------------------------------------- FM

/** FM signal with peak deviation `df` (Hz) for a tone `fa`. */
export function fmSample(t: number, df: number, fa: number, fc: number, a = 1): number {
  return a * Math.sin(TAU * fc * t + (df / fa) * Math.sin(TAU * fa * t));
}

/** Instantaneous frequency (Hz) of that FM signal. */
export const fmFrequency = (t: number, df: number, fa: number, fc: number) =>
  fc + df * Math.cos(TAU * fa * t);

/** Modulation index β = Δf / fa. */
export const fmIndex = (df: number, fa: number) => df / fa;

/** Carson's rule: bandwidth that holds about 98 % of the power. */
export const carson = (df: number, fa: number) => 2 * (df + fa);

/** Bessel function of the first kind, integer order, by its power series. */
export function besselJ(n: number, x: number): number {
  const order = Math.abs(n);
  let term = Math.pow(x / 2, order);
  for (let k = 1; k <= order; k++) term /= k;
  let sum = term;
  for (let k = 1; k < 200; k++) {
    term *= -(x * x) / 4 / (k * (k + order));
    sum += term;
    if (Math.abs(term) < 1e-14 * Math.max(1, Math.abs(sum))) break;
  }
  return n < 0 && order % 2 === 1 ? -sum : sum;
}

/** Spectrum lines (Hz, |amplitude|) of tone-modulated FM, down to `floor`. */
export function fmSpectrum(
  df: number,
  fa: number,
  fc: number,
  floor = 0.01,
  a = 1,
): [number, number][] {
  const beta = fmIndex(df, fa);
  const lines: [number, number][] = [];
  const nMax = Math.ceil(beta + 10);
  for (let n = -nMax; n <= nMax; n++) {
    const amp = Math.abs(a * besselJ(n, beta));
    if (amp >= floor) lines.push([fc + n * fa, amp]);
  }
  return lines;
}

/**
 * Signal-to-noise improvement of the FM demodulator above threshold, for a
 * single tone (the classic 3β²(β + 1), input noise taken in the Carson
 * bandwidth), in dB.
 */
export const fmAdvantageDb = (beta: number) => 10 * Math.log10(3 * beta * beta * (beta + 1));

// ---------------------------------------------------------------- tuned circuit

/** Resonant frequency (Hz) of L (H) and C (F). */
export const resonance = (l: number, c: number) => 1 / (TAU * Math.sqrt(l * c));

/** Capacitance (F) that tunes L (H) to f (Hz). */
export const tuningCapacitance = (l: number, f: number) => 1 / (TAU * TAU * f * f * l);

/**
 * Response (0 to 1) of a parallel tuned circuit of quality factor q, tuned to
 * f0, to a signal at f.
 */
export const tunedResponse = (f: number, f0: number, q: number) =>
  1 / Math.sqrt(1 + q * q * (f / f0 - f0 / f) ** 2);

/** Rejection in dB (positive) of a signal at f by a circuit tuned to f0. */
export const rejectionDb = (f: number, f0: number, q: number) =>
  -20 * Math.log10(tunedResponse(f, f0, q));

// ---------------------------------------------------------------- decibels

export const dbToRatio = (db: number) => Math.pow(10, db / 10);
export const ratioToDb = (r: number) => 10 * Math.log10(r);
/** dBm to watts. */
export const dbmToW = (dbm: number) => Math.pow(10, dbm / 10) / 1000;
/** dBµV across 75 Ω from dBm. */
export const dbmToDbuv75 = (dbm: number) => dbm + 108.75;
