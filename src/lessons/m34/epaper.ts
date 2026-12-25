/**
 * Lesson 34.7: one microcapsule of electrophoretic paper. `white` is how far
 * the white particles moved to the top (1 = white seen from the front, 0 =
 * black). A voltage across the capsule pushes the charged particles; with no
 * voltage, they stay where they are (the image needs no energy to stay).
 *
 * Particles resting at the top or at the bottom take a while to come loose,
 * so they move slower near the ends: the same pulse moves a pixel that
 * started grey further than one that started black or white. That is the
 * ghost of the fast update. Times are typical of a reader at 25 °C.
 */

/** Drive voltage of the panel (V). */
export const DRIVE = 15;
/** Time a pixel takes to go from black to white at 15 V and 25 °C (s, typical). */
export const FULL_SWING = 0.3;
const STEP = 0.001;

/** Speed relative to the middle of the swing: slower near the ends. */
const mobility = (white: number) => 0.35 + 0.65 * Math.sin(Math.PI * Math.min(Math.max(white, 0), 1));

/** How much slower the particles are when cold (1 at 25 °C, about 2,8 at 10 °C). */
export const coldFactor = (celsius: number) => Math.pow(2, (25 - celsius) / 10);

/** Mean mobility over the swing, so a full swing takes FULL_SWING. */
const MEAN = (() => {
  let s = 0;
  const n = 1000;
  for (let i = 0; i < n; i++) s += 1 / mobility((i + 0.5) / n);
  return n / s;
})();

/** Applies a voltage for some seconds and returns the new state. */
export function pulse(white: number, volts: number, seconds: number, celsius = 25): number {
  let w = white;
  const rate = (volts / DRIVE / FULL_SWING / MEAN) / coldFactor(celsius);
  for (let t = 0; t < seconds - 1e-9; t += STEP) {
    w += rate * mobility(w) * Math.min(STEP, seconds - t);
    if (w <= 0) return 0;
    if (w >= 1) return 1;
  }
  return w;
}

/** Time (s) at full voltage to go from one state to another. */
export function timeBetween(from: number, to: number, celsius = 25): number {
  const volts = to >= from ? DRIVE : -DRIVE;
  let w = from;
  let t = 0;
  while ((volts > 0 ? w < to : w > to) && t < 10) {
    w = pulse(w, volts, STEP, celsius);
    t += STEP;
  }
  return t;
}

export type Update = 'rapida' | 'completa';

/** Length of the single pulse of the fast mode (s, typical). */
export const FAST_PULSE = 0.2;

export interface UpdateResult {
  /** Final state of each pixel. */
  pixels: number[];
  /** Total time of the waveform (s). */
  time: number;
  /** Largest difference between pixels that should be equal. */
  ghost: number;
  /** The screen flashes black and white on the way. */
  flashes: boolean;
}

/**
 * Drives every pixel to black (0) or white (1). The fast update applies the
 * same short pulse to every pixel; the full update first takes every pixel
 * to the target, then to the opposite colour and back, so all of them start
 * from the same place.
 */
export function update(start: number[], target: 0 | 1, mode: Update, celsius = 25): UpdateResult {
  const toward = target === 1 ? DRIVE : -DRIVE;
  if (mode === 'rapida') {
    const pixels = start.map((w) => pulse(w, toward, FAST_PULSE, celsius));
    return {
      pixels,
      time: FAST_PULSE,
      ghost: Math.max(...pixels) - Math.min(...pixels),
      flashes: false,
    };
  }
  const swing = 1.2 * FULL_SWING * coldFactor(celsius);
  const steps: [number, number][] =
    target === 1
      ? [
          [-DRIVE, swing],
          [DRIVE, swing],
        ]
      : [
          [DRIVE, swing],
          [-DRIVE, swing],
        ];
  // Black, white and back: three swings that erase where each pixel started.
  steps.unshift([toward, swing]);
  const pixels = start.map((w) => steps.reduce((x, [v, t]) => pulse(x, v, t, celsius), w));
  return {
    pixels,
    time: steps.reduce((a, [, t]) => a + t, 0),
    ghost: Math.max(...pixels) - Math.min(...pixels),
    flashes: true,
  };
}
