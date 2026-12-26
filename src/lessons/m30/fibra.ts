/**
 * Lesson 30.7: light inside a fiber, by ray optics. The drawing is a
 * multimode-like fiber with its core exaggerated: core index 1,48,
 * cladding 1,46, so the critical angle is 80,6° and the numerical aperture
 * 0,24. Lengths are in core half-widths (a = 1). The fiber runs straight,
 * bends 90° with radius `bend` (measured to its centre line) and runs
 * straight again. A ray reflects at every wall it meets at more than the
 * critical angle from the normal and escapes at the first one it does not.
 */

export const N_CORE = 1.48;
export const N_CLAD = 1.46;
export const CRITICAL = Math.asin(N_CLAD / N_CORE);
export const NA = Math.sqrt(N_CORE ** 2 - N_CLAD ** 2);
/** Largest launch angle from the axis, in air, that the fiber guides (rad). */
export const ACCEPTANCE = Math.asin(NA);

export const LEAD = 40;
export const TAIL = 30;

type V = [number, number];

export interface Trace {
  points: V[];
  arrived: boolean;
  /** Where the ray left the core, if it did. */
  escape?: V;
  /** Escaped in the straight part before the bend (launched outside the acceptance cone). */
  early?: boolean;
}

const EPS = 1e-9;

interface Hit {
  t: number;
  normal: V;
  exit?: boolean;
}

function lineHit(
  p: V,
  d: V,
  axis: 0 | 1,
  value: number,
  lo: number,
  hi: number,
  out: Hit[],
  exit = false,
) {
  if (Math.abs(d[axis]) < EPS) return;
  const t = (value - p[axis]) / d[axis];
  if (t <= 1e-7) return;
  const other = p[1 - axis]! + t * d[1 - axis]!;
  if (other < lo - 1e-9 || other > hi + 1e-9) return;
  const normal: V = axis === 0 ? [1, 0] : [0, 1];
  out.push({ t, normal, exit });
}

function circleHit(p: V, d: V, c: V, r: number, out: Hit[]) {
  const f: V = [p[0] - c[0], p[1] - c[1]];
  const b = f[0] * d[0] + f[1] * d[1];
  const cc = f[0] ** 2 + f[1] ** 2 - r * r;
  const disc = b * b - cc;
  if (disc < 0) return;
  for (const t of [-b - Math.sqrt(disc), -b + Math.sqrt(disc)]) {
    if (t <= 1e-7) continue;
    const x: V = [p[0] + t * d[0], p[1] + t * d[1]];
    // Only the quarter from (L, 0) to (L + R, R): x ≥ L and y ≤ R.
    if (x[0] < c[0] - 1e-9 || x[1] > c[1] + 1e-9) continue;
    out.push({ t, normal: [(x[0] - c[0]) / r, (x[1] - c[1]) / r] });
  }
}

/**
 * Trace a ray launched from the fiber end at height `y0` (−1 to 1) with
 * `angle` (rad, in air, from the axis) through a fiber that bends with
 * centre-line radius `bend` (≥ 2).
 */
export function trace(angle: number, bend: number, y0 = 0): Trace {
  const inside = Math.asin(Math.sin(angle) / N_CORE);
  let p: V = [0, y0];
  let d: V = [Math.cos(inside), Math.sin(inside)];
  const points: V[] = [p];
  const c: V = [LEAD, bend];
  for (let i = 0; i < 4000; i++) {
    const hits: Hit[] = [];
    lineHit(p, d, 1, -1, 0, LEAD, hits);
    lineHit(p, d, 1, 1, 0, LEAD, hits);
    circleHit(p, d, c, bend - 1, hits);
    circleHit(p, d, c, bend + 1, hits);
    lineHit(p, d, 0, LEAD + bend - 1, bend, bend + TAIL, hits);
    lineHit(p, d, 0, LEAD + bend + 1, bend, bend + TAIL, hits);
    lineHit(p, d, 1, bend + TAIL, LEAD + bend - 1, LEAD + bend + 1, hits, true);
    if (!hits.length) return { points, arrived: false };
    const h = hits.reduce((x, y) => (y.t < x.t ? y : x));
    p = [p[0] + h.t * d[0], p[1] + h.t * d[1]];
    points.push(p);
    if (h.exit) return { points, arrived: true };
    const dot = d[0] * h.normal[0] + d[1] * h.normal[1];
    const incidence = Math.acos(Math.min(1, Math.abs(dot)));
    if (incidence < CRITICAL)
      return { points, arrived: false, escape: p, early: p[0] < LEAD - 1e-6 && p[1] < 1.01 };
    d = [d[0] - 2 * dot * h.normal[0], d[1] - 2 * dot * h.normal[1]];
  }
  return { points, arrived: false };
}

/** Share of the light (0 to 1) launched inside the acceptance cone that gets through the bend. */
export function transmission(bend: number): number {
  let sent = 0;
  let got = 0;
  for (let i = -10; i <= 10; i++) {
    const angle = (ACCEPTANCE * i) / 10.5;
    for (const y0 of [-0.6, -0.3, 0, 0.3, 0.6]) {
      sent++;
      if (trace(angle, bend, y0).arrived) got++;
    }
  }
  return got / sent;
}

/** The same share as a loss in dB. */
export function lossDb(bend: number): number {
  const t = transmission(bend);
  return t <= 0 ? Infinity : -10 * Math.log10(t);
}
