/**
 * Lesson 27.5: a short on VDD_MAIN of the study board. The copper of the
 * line is a resistor network between the parts on it (0,8 mΩ per mm, a
 * typical figure for a wide inner plane of 1/2 oz copper); the short is a
 * fraction of an ohm from one part to ground. The bench supply pushes
 * current in at a capacitor; this file solves the network and says how
 * much each part warms up and what a millivoltmeter reads on it.
 */
import { part, partsOn, type BoardPart } from './placa';

/** Copper resistance of the line (Ω per mm). */
export const OHMS_PER_MM = 0.0008;
/** Supply leads and the probe on the capacitor (Ω). */
export const LEAD_OHMS = 0.05;
/** Each part joins its nearest neighbours on the line. */
const NEIGHBOURS = 3;
export const AMBIENT = 25;

export const NODES: BoardPart[] = partsOn('VDD_MAIN');

/** Parts that can be the short: the capacitors, the PMIC and the RF amplifier. */
export const SHORT_CANDIDATES = NODES.filter(
  (p) => p.kind === 'capacitor' || p.ref === 'U4' || p.ref === 'U7',
).map((p) => p.ref);

export interface Edge {
  a: number;
  b: number;
  ohms: number;
}

const dist = (a: BoardPart, b: BoardPart) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);

/** Copper between the parts: each one to its nearest neighbours. */
export const EDGES: Edge[] = (() => {
  const seen = new Set<string>();
  const edges: Edge[] = [];
  NODES.forEach((p, i) => {
    const near = NODES.map((q, j) => [j, dist(p, q)] as const)
      .filter(([j]) => j !== i)
      .sort((x, y) => x[1] - y[1])
      .slice(0, NEIGHBOURS);
    for (const [j, d] of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ a: Math.min(i, j), b: Math.max(i, j), ohms: Math.max(d, 1) * OHMS_PER_MM });
    }
  });
  // Join the groups that are still apart through their closest pair.
  const group = NODES.map((_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i]!)));
  for (const e of edges) group[root(e.a)] = root(e.b);
  for (;;) {
    let best: [number, number, number] | undefined;
    for (let i = 0; i < NODES.length; i++)
      for (let j = i + 1; j < NODES.length; j++) {
        if (root(i) === root(j)) continue;
        const d = dist(NODES[i]!, NODES[j]!);
        if (!best || d < best[2]) best = [i, j, d];
      }
    if (!best) break;
    const [i, j, d] = best;
    edges.push({ a: i, b: j, ohms: d * OHMS_PER_MM });
    group[root(i)] = root(j);
  }
  return edges;
})();

/** Resistance of the short itself (Ω). */
export function shortOhms(ref: string): number {
  return part(ref).kind === 'ic' ? 0.12 : 0.08;
}

/** Thermal resistance to the board (K/W) and time constant (s) of a part. */
export function thermal(p: BoardPart): { rth: number; tau: number } {
  if (p.kind === 'ic') return { rth: 40, tau: 8 };
  const big = p.size[0] >= 1.5;
  return big ? { rth: 110, tau: 2.5 } : { rth: 160, tau: 1.8 };
}

/** Solves A x = b in place (Gaussian elimination with partial pivoting). */
function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r]![c]!) > Math.abs(a[pivot]![c]!)) pivot = r;
    [a[c], a[pivot]] = [a[pivot]!, a[c]!];
    [b[c], b[pivot]] = [b[pivot]!, b[c]!];
    for (let r = c + 1; r < n; r++) {
      const f = a[r]![c]! / a[c]![c]!;
      if (f === 0) continue;
      for (let k = c; k < n; k++) a[r]![k]! -= f * a[c]![k]!;
      b[r]! -= f * b[c]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]!;
    for (let k = r + 1; k < n; k++) s -= a[r]![k]! * x[k]!;
    x[r] = s / a[r]![r]!;
  }
  return x;
}

export interface ShortField {
  /** Resistance from the injection point to ground (Ω), leads excluded. */
  ohms: number;
  /** Node voltages (V) for 1 A injected. */
  unit: number[];
}

/** Network with 1 A pushed in at `inject` and the short at `short`. */
export function field(inject: string, short: string): ShortField {
  const n = NODES.length;
  const g = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const e of EDGES) {
    const c = 1 / e.ohms;
    g[e.a]![e.a]! += c;
    g[e.b]![e.b]! += c;
    g[e.a]![e.b]! -= c;
    g[e.b]![e.a]! -= c;
  }
  const s = NODES.findIndex((p) => p.ref === short);
  const i = NODES.findIndex((p) => p.ref === inject);
  if (s < 0 || i < 0) throw new Error('Peça fora da VDD_MAIN.');
  g[s]![s]! += 1 / shortOhms(short);
  const b = new Array<number>(n).fill(0);
  b[i] = 1;
  const unit = solve(g, b);
  return { ohms: unit[i]!, unit };
}

export interface Injection {
  volts: number;
  amps: number;
  limiting: boolean;
  /** Line voltage at each node (V). */
  node: number[];
  /** Heat dissipated at each node (W). */
  watts: number[];
}

/** The bench supply on the line: constant voltage until the limit, then constant current. */
export function inject(
  f: ShortField,
  short: string,
  set: { volts: number; limit: number },
): Injection {
  const total = f.ohms + LEAD_OHMS;
  const free = set.volts / total;
  const amps = Math.min(free, set.limit);
  const node = f.unit.map((v) => v * amps);
  const watts = new Array<number>(NODES.length).fill(0);
  const s = NODES.findIndex((p) => p.ref === short);
  watts[s] = (node[s]! * node[s]!) / shortOhms(short);
  for (const e of EDGES) {
    const p = (node[e.a]! - node[e.b]!) ** 2 / e.ohms;
    watts[e.a]! += p / 2;
    watts[e.b]! += p / 2;
  }
  return { volts: amps * total, amps, limiting: free > set.limit, node, watts };
}

/** Temperature (°C) of each node after `seconds` of injection. */
export function temperatures(inj: Injection, seconds: number): number[] {
  return NODES.map((p, k) => {
    const { rth, tau } = thermal(p);
    return AMBIENT + inj.watts[k]! * rth * (1 - Math.exp(-seconds / tau));
  });
}

/** Rosin softens and smokes around this temperature (°C). */
export const ROSIN_MELT = 75;
/** Isopropyl alcohol dries first where the board is above this (°C). */
export const ALCOHOL_DRY = 40;
/** Above this the part and the board around it start to suffer (°C). */
export const TOO_HOT = 150;
