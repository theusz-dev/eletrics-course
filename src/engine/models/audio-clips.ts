/**
 * Test sounds of the `audio-source` device, synthesized here (no recordings):
 * a melody (the opening of "Ode to Joy", public domain), sung vowels and a
 * drum pattern. Each lasts `CLIP_SECONDS`, starts and ends in silence so it
 * loops, and peaks at 1.
 */

export const CLIP_SECONDS = 3.2;
const CLIP_RATE = 48000;
const LENGTH = Math.round(CLIP_SECONDS * CLIP_RATE);
const TAU = 2 * Math.PI;

export const CLIPS = ['melodia', 'voz', 'bateria'] as const;
export type ClipId = (typeof CLIPS)[number];

/** Repeatable noise, −1 to 1 (mulberry32). */
function noise(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 31 - 1;
  };
}

/** Frequency of a MIDI note (69 = A4 = 440 Hz). */
const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Adds a plucked note: harmonics that fade, the higher ones faster. */
function pluck(out: Float32Array, at: number, midi: number, length: number, level: number) {
  const f = pitch(midi);
  const start = Math.round(at * CLIP_RATE);
  const n = Math.min(Math.round(length * CLIP_RATE), out.length - start);
  for (let k = 0; k < n; k++) {
    const t = k / CLIP_RATE;
    const edge = Math.min(1, t / 0.004, (length - t) / 0.03);
    let v = 0;
    for (let h = 1; h <= 7; h++)
      v += (Math.sin(TAU * f * h * t) * Math.exp(-t * (2.5 + 1.8 * h))) / h ** 1.2;
    out[start + k]! += level * edge * v;
  }
}

function melody(): Float32Array {
  const out = new Float32Array(LENGTH);
  const notes = [76, 76, 77, 79, 79, 77, 76, 74];
  notes.forEach((m, k) => pluck(out, k * 0.4, m - 12, 0.4, 1));
  [48, 55, 48, 43].forEach((m, k) => pluck(out, k * 0.8, m, 0.8, 0.8));
  return out;
}

/** Formants (Hz) of the vowels a, e, i, o, u, typical of an adult voice. */
const VOWELS = [
  [730, 1200, 2500],
  [450, 2000, 2600],
  [300, 2300, 3000],
  [480, 850, 2500],
  [320, 750, 2400],
];

/** Glottal pulses through three resonators per vowel. */
function voice(): Float32Array {
  const out = new Float32Array(LENGTH);
  const each = LENGTH / VOWELS.length;
  VOWELS.forEach((formants, v) => {
    const y1 = [0, 0, 0];
    const y2 = [0, 0, 0];
    let phase = 0;
    const start = Math.round(v * each);
    const n = Math.floor(each);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      // A small fall in pitch along each vowel, with vibrato.
      const f0 = 150 - 22 * t + 2.5 * Math.sin((TAU * 5.5 * k) / CLIP_RATE);
      phase = (phase + f0 / CLIP_RATE) % 1;
      const pulse = phase < 0.6 ? Math.sin((Math.PI * phase) / 0.6) ** 2 - 0.5 : -0.5;
      let sum = 0;
      formants.forEach((f, j) => {
        const r = Math.exp((-Math.PI * (60 + 40 * j)) / CLIP_RATE);
        const y =
          pulse * (1 - r) + 2 * r * Math.cos((TAU * f) / CLIP_RATE) * y1[j]! - r * r * y2[j]!;
        y2[j] = y1[j]!;
        y1[j] = y;
        sum += y / (1 + 0.7 * j);
      });
      const envelope = Math.min(1, t / 0.08, (0.92 - t) / 0.15);
      out[start + k] = envelope > 0 ? sum * envelope : 0;
    }
  });
  return out;
}

function drums(): Float32Array {
  const out = new Float32Array(LENGTH);
  const rand = noise(7);
  const hit = (at: number, length: number, wave: (t: number) => number) => {
    const start = Math.round(at * CLIP_RATE);
    const n = Math.min(Math.round(length * CLIP_RATE), LENGTH - start);
    for (let k = 0; k < n; k++) {
      const t = k / CLIP_RATE;
      out[start + k]! += wave(t) * Math.min(1, t / 0.001, (length - t) / 0.02);
    }
  };
  for (let beat = 0; beat < 8; beat++) {
    const at = beat * 0.4;
    // Kick: a sine that falls from 160 to 55 Hz. Snare: noise over a 190 Hz tone.
    if (beat % 2 === 0)
      hit(at, 0.35, (t) => {
        const phase = 55 * t + (105 / 30) * (1 - Math.exp(-30 * t));
        return Math.sin(TAU * phase) * Math.exp(-9 * t);
      });
    else hit(at, 0.25, (t) => (0.45 * rand() + 0.4 * Math.sin(TAU * 190 * t)) * Math.exp(-16 * t));
    for (const off of [0, 0.2]) {
      let last = 0;
      hit(at + off, 0.08, (t) => {
        const r = rand();
        const v = (r - last) * 0.16 * Math.exp(-60 * t);
        last = r;
        return v;
      });
    }
  }
  return out;
}

const MAKERS: Record<ClipId, () => Float32Array> = { melodia: melody, voz: voice, bateria: drums };
const cache = new Map<ClipId, Float32Array>();

/** The samples of a clip, made on first use and normalized to a peak of 1. */
export function clipSamples(id: ClipId): Float32Array {
  let clip = cache.get(id);
  if (!clip) {
    clip = MAKERS[id]();
    let peak = 0;
    for (const v of clip) peak = Math.max(peak, Math.abs(v));
    for (let k = 0; k < clip.length; k++) clip[k]! /= peak;
    cache.set(id, clip);
  }
  return clip;
}

/** Value of a clip at time t, repeating forever (linear interpolation). */
export function clipAt(id: ClipId, t: number): number {
  const clip = clipSamples(id);
  const p = (Math.max(t, 0) * CLIP_RATE) % clip.length;
  const k = Math.floor(p);
  const a = clip[k]!;
  const b = clip[(k + 1) % clip.length]!;
  return a + (b - a) * (p - k);
}
