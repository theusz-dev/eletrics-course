/**
 * Lesson 31.8: position from satellite ranges, in a flat slice of the Earth
 * (two coordinates and the clock, so three satellites are enough; in space
 * it takes four). The receiver's clock is off by an unknown amount, so every
 * measured range (pseudorange) is long by the same c·Δt. Subtracting a guess
 * of the clock error makes the circles meet when the guess is right.
 */
import { EARTH_RADIUS } from './orbita';

export const C_M_US = 299.792458; // metres per microsecond
const ORBIT = EARTH_RADIUS + 20200;

export type Vec = [number, number];

/** Satellites (km), seen from a receiver at the top of the Earth. */
export const SATELLITES: Vec[] = [130, 88, 52].map((a) => {
  const r = (a * Math.PI) / 180;
  return [ORBIT * Math.cos(r), ORBIT * Math.sin(r)];
});

export const RECEIVER: Vec = [0, EARTH_RADIUS];

/** The receiver's clock error in the lesson (µs): it runs this much ahead. */
export const TRUE_CLOCK_US = 87;

const dist = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Measured ranges (km): the true range plus what the clock error adds. */
export const pseudoranges = (clockUs = TRUE_CLOCK_US) =>
  SATELLITES.map((s) => dist(s, RECEIVER) + (clockUs * C_M_US) / 1000);

/** The crossing of two circles nearest to a point. */
export function crossing(c1: Vec, r1: number, c2: Vec, r2: number, near: Vec): Vec | null {
  const d = dist(c1, c2);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h2 = r1 * r1 - a * a;
  if (h2 < 0) return null;
  const h = Math.sqrt(h2);
  const ux = (c2[0] - c1[0]) / d;
  const uy = (c2[1] - c1[1]) / d;
  const px = c1[0] + a * ux;
  const py = c1[1] + a * uy;
  const p1: Vec = [px - h * uy, py + h * ux];
  const p2: Vec = [px + h * uy, py - h * ux];
  return dist(p1, near) < dist(p2, near) ? p1 : p2;
}

export interface Fix {
  /** Corrected ranges (km). */
  ranges: number[];
  /** The three pairwise crossings. */
  corners: Vec[];
  /** Largest distance between two crossings (km): zero when the clock guess is right. */
  spreadKm: number;
  /** Centre of the crossings. */
  estimate: Vec;
  /** Distance from the estimate to the true position (km). */
  errorKm: number;
}

/** What the receiver gets with a guess of its clock error (µs). */
export function fix(guessUs: number): Fix {
  const ranges = pseudoranges().map((p) => p - (guessUs * C_M_US) / 1000);
  const pairs: [number, number][] = [
    [0, 1],
    [1, 2],
    [0, 2],
  ];
  const corners = pairs
    .map(([i, j]) => crossing(SATELLITES[i]!, ranges[i]!, SATELLITES[j]!, ranges[j]!, RECEIVER))
    .filter((p): p is Vec => p !== null);
  let spreadKm = 0;
  for (const a of corners) for (const b of corners) spreadKm = Math.max(spreadKm, dist(a, b));
  const estimate: Vec = [
    corners.reduce((s, p) => s + p[0], 0) / corners.length,
    corners.reduce((s, p) => s + p[1], 0) / corners.length,
  ];
  return { ranges, corners, spreadKm, estimate, errorKm: dist(estimate, RECEIVER) };
}

/** The clock guess that makes the crossings meet (µs), by golden-section search. */
export function solveClock(lo = -300, hi = 300): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let a = lo;
  let b = hi;
  for (let k = 0; k < 80; k++) {
    const c = b - g * (b - a);
    const d = a + g * (b - a);
    if (fix(c).spreadKm < fix(d).spreadKm) b = d;
    else a = c;
  }
  return (a + b) / 2;
}
