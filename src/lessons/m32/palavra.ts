/**
 * Lesson 32.6: keyword spotting. One second of audio at 16 kHz is cut into
 * 49 frames of 30 ms, 20 ms apart, and each frame into the energy of 40
 * bands spaced like the ear hears (mel bands): 1.960 numbers in place of
 * 16.000. The spectrograms here are stylised (formants of the vowels,
 * bursts of the consonants, the hiss of the "s"), not recordings.
 *
 * Detection: the model gives a score from 0 to 1 four times per second.
 * The scores of the background (TV on) and of the word are modelled as
 * correlated noise in the logit (consecutive windows overlap, so they look
 * alike). Counting is empirical over one hour of TV and 200 times the word.
 */
import { gaussian } from './aleatorio';

export const FRAMES = 49;
export const BANDS = 40;
export const SAMPLE_RATE = 16_000;
/** Inferences per second (a new 1 s window every 250 ms). */
export const RATE = 4;

export type ClipId = 'liga' | 'desliga' | 'tv' | 'silencio';

export const CLIPS: { id: ClipId; label: string }[] = [
  { id: 'liga', label: '"Liga"' },
  { id: 'desliga', label: '"Desliga"' },
  { id: 'tv', label: 'TV ligada' },
  { id: 'silencio', label: 'Silêncio' },
];

interface Segment {
  from: number;
  to: number;
  /** Band centres and strengths: vowels have formants, "s" is a hiss up high. */
  peaks?: [number, number][];
  hiss?: [number, number];
  burst?: boolean;
}

const VOWEL_I: [number, number][] = [
  [4, 1],
  [29, 0.7],
  [33, 0.4],
];
const VOWEL_A: [number, number][] = [
  [12, 1],
  [18, 0.8],
  [30, 0.3],
];
const VOWEL_E: [number, number][] = [
  [8, 1],
  [25, 0.7],
  [32, 0.3],
];
const L: [number, number][] = [
  [5, 0.6],
  [20, 0.3],
];

const liga = (t0: number): Segment[] => [
  { from: t0, to: t0 + 0.08, peaks: L },
  { from: t0 + 0.08, to: t0 + 0.22, peaks: VOWEL_I },
  { from: t0 + 0.22, to: t0 + 0.26, burst: true },
  { from: t0 + 0.26, to: t0 + 0.46, peaks: VOWEL_A },
];

const SEGMENTS: Record<ClipId, Segment[]> = {
  liga: liga(0.3),
  desliga: [
    { from: 0.12, to: 0.15, burst: true },
    { from: 0.15, to: 0.27, peaks: VOWEL_E },
    { from: 0.27, to: 0.38, hiss: [30, 39] },
    ...liga(0.38),
  ],
  tv: [],
  silencio: [],
};

/** Energy (0 to 1) of each band in each frame. */
export function spectrogram(id: ClipId, seed = 1): number[][] {
  const g = gaussian(seed + id.length * 13);
  const out: number[][] = [];
  for (let f = 0; f < FRAMES; f++) {
    const t = 0.015 + f * 0.02;
    const row: number[] = [];
    for (let b = 0; b < BANDS; b++) {
      let e = id === 'silencio' ? 0.04 : 0.07;
      if (id === 'tv') {
        // Music and voices of the TV: a few lines that wander, over a broad floor.
        const line1 = 9 + 3 * Math.sin(t * 7);
        const line2 = 21 + 4 * Math.sin(t * 4 + 1);
        e =
          0.22 + 0.4 * Math.exp(-((b - line1) ** 2) / 4) + 0.3 * Math.exp(-((b - line2) ** 2) / 6);
        e *= 0.75 + 0.25 * Math.sin(t * 23 + b * 0.3);
      }
      for (const s of SEGMENTS[id]) {
        if (t < s.from || t > s.to) continue;
        if (s.burst) e += 0.55;
        if (s.hiss && b >= s.hiss[0])
          e += 0.6 * ((b - s.hiss[0] + 1) / (s.hiss[1] - s.hiss[0] + 1));
        for (const [c, a] of s.peaks ?? []) e += 0.85 * a * Math.exp(-((b - c) ** 2) / 3);
      }
      row.push(Math.min(1, Math.max(0, e + 0.03 * g())));
    }
    out.push(row);
  }
  return out;
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const logit = (p: number) => Math.log(p / (1 - p));

/** Logit of the score: mean and spread for the background and for the word. */
export const BACKGROUND = { mean: -4, sd: 1.6 };
export const WORD = { mean: 2.2, sd: 1.4 };
/** Correlation between the scores of consecutive windows. */
export const CORRELATION = 0.6;

function correlated(n: number, mean: number, sd: number, seed: number): number[] {
  const g = gaussian(seed);
  const out: number[] = [];
  let z = g();
  for (let i = 0; i < n; i++) {
    if (i > 0) z = CORRELATION * z + Math.sqrt(1 - CORRELATION ** 2) * g();
    out.push(sigmoid(mean + sd * z));
  }
  return out;
}

/** One hour of TV, in windows. */
const TV_HOUR = correlated(3600 * RATE, BACKGROUND.mean, BACKGROUND.sd, 21);
/** Each time the word is said, three windows hold it whole. */
const SAID = 200;
const WORD_WINDOWS = Array.from({ length: SAID }, (_, i) =>
  correlated(3, WORD.mean, WORD.sd, 1000 + i),
);

/** Counts detections: the score passes the threshold (in `confirm` consecutive windows). */
function detections(scores: number[], threshold: number, confirm: number): number {
  let run = 0;
  let count = 0;
  let armed = true;
  for (const s of scores) {
    run = s > threshold ? run + 1 : 0;
    if (run >= confirm && armed) {
      count++;
      armed = false;
    }
    if (run === 0) armed = true;
  }
  return count;
}

export interface Tradeoff {
  /** False activations in one hour of TV. */
  falsePerHour: number;
  /** Fraction of the times the word was said and the device did not react. */
  missed: number;
}

export function tradeoff(threshold: number, confirm: 1 | 2): Tradeoff {
  const falsePerHour = detections(TV_HOUR, threshold, confirm);
  let heard = 0;
  for (const w of WORD_WINDOWS) if (detections(w, threshold, confirm) > 0) heard++;
  return { falsePerHour, missed: 1 - heard / SAID };
}

/** Score the model gives each sample clip (the one the spectrogram shows). */
export const CLIP_SCORE: Record<ClipId, number> = {
  liga: sigmoid(WORD.mean + 0.6),
  desliga: sigmoid(-1.2),
  tv: sigmoid(BACKGROUND.mean + 1),
  silencio: sigmoid(BACKGROUND.mean - 2),
};

export { logit };
