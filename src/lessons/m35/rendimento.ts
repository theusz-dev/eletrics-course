/**
 * Lesson 35.9: how many chips come out of a wafer, and how many work.
 *
 * - Gross dies (classic estimate): π·(d/2)²/S − π·d/√(2·S).
 * - Poisson yield: Y = e^(−D·A), D defects per cm², A die area in cm².
 * - The map: whole dies inside the wafer minus a 3 mm edge, and defects
 *   dropped at random (Poisson in number, uniform in place).
 */

/** Edge of the wafer where no die is good (mm). */
export const EDGE = 3;

export const grossDiesEstimate = (diameter: number, dieArea: number) =>
  (Math.PI * (diameter / 2) ** 2) / dieArea - (Math.PI * diameter) / Math.sqrt(2 * dieArea);

/** Poisson yield for `density` defects/cm² and a die of `dieArea` mm². */
export const poissonYield = (density: number, dieArea: number) =>
  Math.exp(-density * (dieArea / 100));

export interface Die {
  /** Lower-left corner (mm, wafer centre at 0,0). */
  x: number;
  y: number;
  good: boolean;
}

/** Whole square dies of `side` mm that fit inside the usable circle. */
export function placeDies(diameter: number, side: number): Die[] {
  const r = diameter / 2 - EDGE;
  const n = Math.ceil(r / side) + 1;
  const out: Die[] = [];
  // Grid offset by half a die: usually fits a few more than a centred one.
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++) {
      const x = i * side;
      const y = j * side;
      const far = Math.max(Math.hypot(x, y), Math.hypot(x + side, y), Math.hypot(x, y + side));
      if (far <= r && Math.hypot(x + side, y + side) <= r) out.push({ x, y, good: true });
    }
  return out;
}

/** Small deterministic generator, so the map is the same on every page load. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Poisson-distributed count with mean `mean` (normal approximation above 50). */
function poissonCount(mean: number, rand: () => number): number {
  if (mean > 50) {
    const u = Math.max(rand(), 1e-12);
    const v = rand();
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    return Math.max(0, Math.round(mean + z * Math.sqrt(mean)));
  }
  const l = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > l);
  return k - 1;
}

/** Defects (mm) on the whole wafer for `density` defects/cm². */
export function dropDefects(diameter: number, density: number, seed: number): [number, number][] {
  const rand = rng(seed);
  const r = diameter / 2;
  const mean = (density * (Math.PI * r * r)) / 100;
  const count = poissonCount(mean, rand);
  const out: [number, number][] = [];
  for (let k = 0; k < count; k++) {
    const rr = r * Math.sqrt(rand());
    const a = 2 * Math.PI * rand();
    out.push([rr * Math.cos(a), rr * Math.sin(a)]);
  }
  return out;
}

/** The map: dies, with those hit by a defect marked bad. */
export function waferMap(diameter: number, side: number, density: number, seed = 11) {
  const dies = placeDies(diameter, side);
  const defects = dropDefects(diameter, density, seed);
  for (const [x, y] of defects) {
    const i = Math.floor(x / side);
    const j = Math.floor(y / side);
    const die = dies.find((d) => Math.round(d.x / side) === i && Math.round(d.y / side) === j);
    if (die) die.good = false;
  }
  const good = dies.filter((d) => d.good).length;
  return { dies, defects, good, yield: dies.length ? good / dies.length : 0 };
}

/** Cost of each good die. */
export const costPerGoodDie = (waferCost: number, goodDies: number) =>
  goodDies > 0 ? waferCost / goodDies : Infinity;
