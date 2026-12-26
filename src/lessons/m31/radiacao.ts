/**
 * Lesson 31.9: a day of a 256-word memory in low orbit. Particles flip bits
 * at a steady rate, twenty times faster while the satellite crosses the South
 * Atlantic Anomaly (six orbits a day, 12 minutes each). Rates are about a
 * thousand times those of a real memory of this size, so that a day shows
 * what a real one takes years to show. The protection decides what the
 * software reads at the end of the day:
 *
 * - none: any flipped bit is an error;
 * - EDAC (Hamming code that corrects one bit per word): a word is lost when
 *   two of its bits flip before the next scrub;
 * - TMR (three copies, bit by bit vote): a bit is lost when the same bit
 *   flips in two copies before the next scrub.
 *
 * A scrub reads every word, corrects it and writes it back.
 */

export const WORDS = 256;
export const BITS = 32;
export const ORBIT_MIN = 94.5;
export const SAA_ORBITS = [1, 2, 3, 4, 5, 6];
export const SAA_MIN = 12;
/** Upsets per hour in the whole memory, outside and inside the anomaly. */
export const RATE_QUIET = 3;
export const RATE_SAA = 60;

export const PROTECTIONS = [
  { id: 'nenhuma', label: 'Nenhuma' },
  { id: 'edac', label: 'EDAC (código de Hamming)' },
  { id: 'tmr', label: 'TMR (três cópias e votação)' },
] as const;

export const SCRUBS = [
  { id: 'nunca', label: 'Nunca', minutes: Infinity },
  { id: 'hora', label: 'A cada hora', minutes: 60 },
  { id: 'minuto', label: 'A cada minuto', minutes: 1 },
] as const;

export type ProtectionId = (typeof PROTECTIONS)[number]['id'];
export type ScrubId = (typeof SCRUBS)[number]['id'];

/** Small deterministic random generator, so the lesson and the tests see the same day. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const inSaa = (minute: number) => {
  const orbit = Math.floor(minute / ORBIT_MIN);
  return SAA_ORBITS.includes(orbit) && minute - orbit * ORBIT_MIN < SAA_MIN;
};

export interface Upset {
  minute: number;
  word: number;
  bit: number;
  copy: number;
}

/** The day's upsets, one-minute steps; with TMR the memory is three times larger. */
export function upsets(copies: number, seed = 31): Upset[] {
  const rnd = mulberry32(seed);
  const out: Upset[] = [];
  for (let m = 0; m < 1440; m++) {
    const rate = ((inSaa(m) ? RATE_SAA : RATE_QUIET) / 60) * copies;
    // Poisson count for this minute.
    let n = 0;
    let p = Math.exp(-rate);
    let s = p;
    const u = rnd();
    while (u > s && n < 50) {
      n++;
      p *= rate / n;
      s += p;
    }
    for (let k = 0; k < n; k++)
      out.push({
        minute: m + rnd(),
        word: Math.floor(rnd() * WORDS),
        bit: Math.floor(rnd() * BITS),
        copy: Math.floor(rnd() * copies),
      });
  }
  return out;
}

export type WordState = 'ok' | 'corrigida' | 'perdida';

export interface MemoryDay {
  upsets: Upset[];
  /** State of each word at the end of the day. */
  words: WordState[];
  lost: number;
  corrected: number;
}

export function simulateDay(protection: ProtectionId, scrub: ScrubId, seed = 31): MemoryDay {
  const copies = protection === 'tmr' ? 3 : 1;
  const all = upsets(copies, seed);
  const every = SCRUBS.find((s) => s.id === scrub)!.minutes;
  const words: WordState[] = Array.from({ length: WORDS }, () => 'ok');
  // Flipped bits waiting for the next scrub: word → set of "copy:bit".
  let pending = new Map<number, Set<string>>();
  const lostForGood = new Set<number>();
  const check = (bits: Set<string>): boolean => {
    if (protection === 'nenhuma') return bits.size > 0;
    if (protection === 'edac') return bits.size >= 2;
    const byBit = new Map<string, number>();
    for (const key of bits) {
      const bit = key.split(':')[1]!;
      byBit.set(bit, (byBit.get(bit) ?? 0) + 1);
    }
    return [...byBit.values()].some((n) => n >= 2);
  };
  const scrubNow = () => {
    for (const [word, bits] of pending) {
      if (check(bits)) lostForGood.add(word);
      else if (bits.size > 0 && protection !== 'nenhuma') words[word] = 'corrigida';
    }
    pending = new Map();
  };
  let nextScrub = every;
  for (const u of all) {
    while (u.minute >= nextScrub) {
      scrubNow();
      nextScrub += every;
    }
    const bits = pending.get(u.word) ?? new Set<string>();
    const key = `${u.copy}:${u.bit}`;
    // The same bit flipping twice puts it back.
    if (bits.has(key)) bits.delete(key);
    else bits.add(key);
    pending.set(u.word, bits);
  }
  // End of the day: the software reads the memory.
  scrubNow();
  for (const w of lostForGood) words[w] = 'perdida';
  return {
    upsets: all,
    words,
    lost: words.filter((w) => w === 'perdida').length,
    corrected: words.filter((w) => w === 'corrigida').length,
  };
}
