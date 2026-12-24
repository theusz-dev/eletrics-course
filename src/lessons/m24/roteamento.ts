/**
 * Routing rules of the study board of module 24: which pads are already
 * joined, what a design-rule check complains about, how much a trace heats
 * up and a small router that finds a path by itself. Pure functions, in
 * layout millimetres; the board is in `three/parts/_driver-board-layout.ts`.
 */
import {
  DRIVER_BOARD,
  DRIVER_HOLES,
  DRIVER_PADS,
  DRIVER_SLOTS,
  isLoadNet,
  NETS,
  type DriverPad,
  type NetId,
  type Track,
} from '../../three/parts/_driver-board-layout';
import type { Point } from '../../three/pcb/layout';

/** Rules of the exercise (mm, °C). */
export const RULES = {
  /** Copper of different nets on the same side of the board. */
  clearance: 0.25,
  /** Between two contacts of the relay (the full load voltage when open). */
  loadClearance: 1.5,
  /** Command side to load side. */
  isolation: 3,
  /** Copper to the board edge, holes and slots. */
  edge: 0.5,
  /** Allowed heating of a trace above the air. */
  maxRise: 20,
} as const;

export const NET_LABELS: Record<NetId, string> = {
  VCC: '5 V',
  SIN: 'Sinal',
  BASE: 'Base de Q1',
  COL: 'Coletor de Q1',
  LED: 'LED',
  GND: 'GND',
  COM: 'Comum (C)',
  NA: 'Contato NA',
  NF: 'Contato NF',
};

/** Current of each net with the relay on (A): 5 V over a 70 Ω coil, 3,3 V on the signal. */
export function netCurrent(net: NetId, load: number): number {
  if (net === 'COM' || net === 'NA') return load;
  // The NF contact carries the load when the relay is off.
  if (net === 'NF') return load;
  if (net === 'VCC' || net === 'COL' || net === 'GND') return 5 / 70;
  if (net === 'SIN') return 0.004;
  if (net === 'BASE') return (3.3 - 0.7) / 1000;
  return (3.3 - 2) / 1000;
}

/* ------------------------------------------------------------ heating -- */

const MM_PER_MIL = 0.0254;
const RHO_COPPER = 1.72e-8;

/**
 * Heating (°C above the air) of an outer-layer trace, from the IPC-2221
 * curve I = 0,048 · ΔT^0,44 · A^0,725 (A in mil²) solved for ΔT.
 */
export function traceRise(amps: number, widthMm: number, copperUm = 35): number {
  if (amps <= 0) return 0;
  const area = (widthMm / MM_PER_MIL) * (copperUm / 1000 / MM_PER_MIL);
  return (amps / (0.048 * area ** 0.725)) ** (1 / 0.44);
}

/** Smallest width (mm) that keeps the heating at `rise`. */
export function traceWidth(amps: number, rise: number, copperUm = 35): number {
  const area = (amps / (0.048 * rise ** 0.44)) ** (1 / 0.725);
  return (area / (copperUm / 1000 / MM_PER_MIL)) * MM_PER_MIL;
}

export function trackLength(points: Point[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1]!, points[i]!);
  return sum;
}

/** Resistance (Ω) at 20 °C. */
export function traceResistance(lengthMm: number, widthMm: number, copperUm = 35): number {
  return (RHO_COPPER * (lengthMm / 1000)) / ((widthMm / 1000) * (copperUm / 1e6));
}

/* ----------------------------------------------------------- geometry -- */

export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function pointSegment(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len;
  const u = Math.min(1, Math.max(0, t));
  return dist(p, [a[0] + u * dx, a[1] + u * dy]);
}

const cross = (o: Point, a: Point, b: Point) =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  return cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
}

export function segmentDistance(a: Point, b: Point, c: Point, d: Point): number {
  if (segmentsCross(a, b, c, d)) return 0;
  return Math.min(
    pointSegment(a, c, d),
    pointSegment(b, c, d),
    pointSegment(c, a, b),
    pointSegment(d, a, b),
  );
}

type Segment = [Point, Point];

export const segmentsOf = (points: Point[]): Segment[] =>
  points.slice(1).map((p, i) => [points[i]!, p]);

function polylineDistance(a: Point[], b: Point[]): number {
  let best = Infinity;
  for (const [p, q] of segmentsOf(a))
    for (const [r, s] of segmentsOf(b)) best = Math.min(best, segmentDistance(p, q, r, s));
  return best;
}

/** Distance from a segment to the copper of a pad (0 inside it). */
function padDistance(pad: DriverPad, a: Point, b: Point): number {
  const r = pad.size / 2;
  if (pad.shape !== 'square') return Math.max(0, segmentDistance(a, b, pad.at, pad.at) - r);
  const [x, y] = pad.at;
  if (Math.abs(a[0] - x) <= r && Math.abs(a[1] - y) <= r) return 0;
  const box: Point[] = [
    [x - r, y - r],
    [x + r, y - r],
    [x + r, y + r],
    [x - r, y + r],
    [x - r, y - r],
  ];
  return polylineDistance([a, b], box);
}

const trackPad = (track: Track, pad: DriverPad) =>
  Math.min(...segmentsOf(track.points).map(([a, b]) => padDistance(pad, a, b)));

/** Clearance the rules ask between two nets. */
export function clearanceBetween(a: NetId, b: NetId): number {
  if (isLoadNet(a) !== isLoadNet(b)) return RULES.isolation;
  return isLoadNet(a) ? RULES.loadClearance : RULES.clearance;
}

/** Distance from a segment's centre line to the nearest hole, slot or edge. */
function edgeDistance(a: Point, b: Point): number {
  const { width: W, height: H } = DRIVER_BOARD;
  let best = Math.min(
    ...[a, b].flatMap(([x, y]) => [x, y, W - x, H - y]),
    ...DRIVER_HOLES.map((h) => segmentDistance(a, b, h.at, h.at) - h.drill / 2),
  );
  for (const s of DRIVER_SLOTS)
    best = Math.min(best, segmentDistance(a, b, s.from, s.to) - s.width / 2);
  return best;
}

/* ------------------------------------------------------- connectivity -- */

export const padsOfNet = (net: NetId) => DRIVER_PADS.filter((p) => p.net === net);

interface Cluster {
  pads: DriverPad[];
  tracks: Track[];
}

/** Groups of pads and traces of a net that are already joined. */
export function clusters(net: NetId, tracks: Track[], plane: boolean): Cluster[] {
  const pads = padsOfNet(net);
  const own = tracks.filter((t) => t.net === net);
  const parent = [...pads, ...own].map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  const join = (a: number, b: number) => (parent[find(a)] = find(b));
  own.forEach((t, i) => {
    pads.forEach((pad, k) => {
      if (trackPad(t, pad) === 0) join(pads.length + i, k);
    });
    for (let j = 0; j < i; j++)
      if (polylineDistance(t.points, own[j]!.points) < (t.width + own[j]!.width) / 2)
        join(pads.length + i, pads.length + j);
  });
  if (net === 'GND' && plane) pads.forEach((_, k) => join(k, 0));
  const groups = new Map<number, Cluster>();
  parent.forEach((_, i) => {
    const root = find(i);
    const group = groups.get(root) ?? { pads: [], tracks: [] };
    if (i < pads.length) group.pads.push(pads[i]!);
    else group.tracks.push(own[i - pads.length]!);
    groups.set(root, group);
  });
  return [...groups.values()].filter((g) => g.pads.length > 0);
}

export interface Airwire {
  net: NetId;
  from: DriverPad;
  to: DriverPad;
}

/** Connections still missing (the "ratsnest"), as the shortest pad-to-pad lines. */
export function airwires(tracks: Track[], plane: boolean): Airwire[] {
  const out: Airwire[] = [];
  for (const net of NETS) {
    const groups = clusters(net, tracks, plane).map((c) => c.pads);
    while (groups.length > 1) {
      let best: { d: number; j: number; from: DriverPad; to: DriverPad } | null = null;
      for (let j = 1; j < groups.length; j++)
        for (const from of groups[0]!)
          for (const to of groups[j]!) {
            const d = dist(from.at, to.at);
            if (!best || d < best.d) best = { d, j, from, to };
          }
      out.push({ net, from: best!.from, to: best!.to });
      groups[0]!.push(...groups.splice(best!.j, 1)[0]!);
    }
  }
  return out;
}

/* ------------------------------------------------------------- checks -- */

export type ProblemKind = 'curto' | 'isolacao' | 'distancia' | 'borda' | 'calor';

export interface Problem {
  kind: ProblemKind;
  /** Indexes of the traces involved. */
  tracks: number[];
  message: string;
}

const mm = (v: number) => `${v.toFixed(1).replace('.', ',')} mm`;

/** Design-rule check of the traces (the pads alone already respect the rules). */
export function checkRules(tracks: Track[], load: number, copperUm = 35): Problem[] {
  const out: Problem[] = [];
  const compare = (gap: number, a: NetId, b: NetId, involved: number[], other: string) => {
    const names = `${NET_LABELS[a]} e ${other}`;
    if (gap <= 0) out.push({ kind: 'curto', tracks: involved, message: `Curto entre ${names}.` });
    else if (gap < clearanceBetween(a, b) - 1e-6) {
      const isolation = isLoadNet(a) !== isLoadNet(b);
      out.push({
        kind: isolation ? 'isolacao' : 'distancia',
        tracks: involved,
        message: isolation
          ? `Só ${mm(gap)} entre ${names}: o lado da carga pede ${mm(RULES.isolation)} do lado do comando.`
          : `Só ${gap.toFixed(2).replace('.', ',')} mm entre ${names}: a regra pede ${String(clearanceBetween(a, b)).replace('.', ',')} mm.`,
      });
    }
  };
  tracks.forEach((t, i) => {
    for (let j = 0; j < i; j++) {
      const u = tracks[j]!;
      if (u.net === t.net) continue;
      const gap = polylineDistance(t.points, u.points) - (t.width + u.width) / 2;
      compare(gap, t.net, u.net, [i, j], NET_LABELS[u.net]);
    }
    for (const pad of DRIVER_PADS)
      if (pad.net !== t.net)
        compare(trackPad(t, pad) - t.width / 2, t.net, pad.net, [i], `a ilha ${pad.id}`);
    const edge = Math.min(...segmentsOf(t.points).map(([a, b]) => edgeDistance(a, b)));
    if (edge - t.width / 2 < RULES.edge - 1e-6)
      out.push({
        kind: 'borda',
        tracks: [i],
        message: `${NET_LABELS[t.net]} passa a menos de ${mm(RULES.edge)} da borda, de um furo ou de uma fenda.`,
      });
    const rise = traceRise(netCurrent(t.net, load), t.width, copperUm);
    if (rise > RULES.maxRise)
      out.push({
        kind: 'calor',
        tracks: [i],
        message:
          rise > 100
            ? `${NET_LABELS[t.net]} esquentaria mais de 100 °C: a trilha é fina demais para a corrente.`
            : `${NET_LABELS[t.net]} esquenta ${Math.round(rise)} °C acima do ar: o limite do exercício é ${RULES.maxRise} °C.`,
      });
  });
  return out;
}

/* ------------------------------------------------------------- router -- */

const STEP = 0.5;

/** Rows and columns of the routing grid. */
const COLS = Math.round(DRIVER_BOARD.width / STEP) + 1;
const ROWS = Math.round(DRIVER_BOARD.height / STEP) + 1;

const DIRS: [number, number][] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

/**
 * Joins the two nearest separate groups of `net` with a trace of `width`
 * that respects every rule (A* on a 0,5 mm grid), or null when none fits.
 */
export function autoRoute(
  net: NetId,
  width: number,
  tracks: Track[],
  plane: boolean,
): Track | null {
  const wire = airwires(tracks, plane).find((w) => w.net === net);
  if (!wire) return null;
  const others = tracks.filter((t) => t.net !== net);
  const foreign = DRIVER_PADS.filter((p) => p.net !== net);
  // Half a grid step of margin on the diagonals.
  const margin = 0.03;
  const memo = new Map<number, boolean>();
  const free = (c: number, r: number): boolean => {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return false;
    const key = r * COLS + c;
    const known = memo.get(key);
    if (known !== undefined) return known;
    const p: Point = [c * STEP, r * STEP];
    const ok =
      edgeDistance(p, p) >= width / 2 + RULES.edge + margin &&
      foreign.every(
        (pad) => padDistance(pad, p, p) >= width / 2 + clearanceBetween(net, pad.net) + margin,
      ) &&
      others.every(
        (t) =>
          polylineDistance([p, p], t.points) >=
          (width + t.width) / 2 + clearanceBetween(net, t.net) + margin,
      );
    memo.set(key, ok);
    return ok;
  };

  const goal = wire.to.at;
  const near = (at: Point) => {
    const out: [number, number][] = [];
    const c0 = Math.floor(at[0] / STEP);
    const r0 = Math.floor(at[1] / STEP);
    for (const c of [c0, c0 + 1]) for (const r of [r0, r0 + 1]) if (free(c, r)) out.push([c, r]);
    return out;
  };
  const targets = new Set(near(goal).map(([c, r]) => r * COLS + c));
  const h = (c: number, r: number) => {
    const dx = Math.abs(c * STEP - goal[0]);
    const dy = Math.abs(r * STEP - goal[1]);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  // State: node and incoming direction, so corners can cost extra.
  const cost = new Map<number, number>();
  const from = new Map<number, number>();
  const heap = new Heap();
  for (const [c, r] of near(wire.from.at)) {
    const key = (r * COLS + c) * 9 + 8;
    cost.set(key, 0);
    heap.push(h(c, r), key);
  }
  for (let key = heap.pop(); key !== undefined; key = heap.pop()) {
    const node = Math.floor(key / 9);
    const dir = key % 9;
    const c = node % COLS;
    const r = Math.floor(node / COLS);
    if (targets.has(node)) {
      const cells: Point[] = [];
      for (let k: number | undefined = key; k !== undefined; k = from.get(k)) {
        const n = Math.floor(k / 9);
        cells.unshift([(n % COLS) * STEP, Math.floor(n / COLS) * STEP]);
      }
      return { net, width, points: simplify([wire.from.at, ...cells, goal]) };
    }
    const g = cost.get(key)!;
    DIRS.forEach(([dc, dr], d) => {
      const turn = dir === 8 ? 0 : Math.min((d - dir + 8) % 8, (dir - d + 8) % 8);
      if (turn > 2 || !free(c + dc, r + dr)) return;
      const next = ((r + dr) * COLS + c + dc) * 9 + d;
      const total = g + Math.hypot(dc, dr) * STEP + turn * 0.4;
      if (total >= (cost.get(next) ?? Infinity)) return;
      cost.set(next, total);
      from.set(next, key);
      heap.push(total + h(c + dc, r + dr), next);
    });
  }
  return null;
}

/** Drops repeated points and the ones in the middle of a straight run. */
export function simplify(points: Point[]): Point[] {
  const out: Point[] = [];
  for (const p of points) {
    if (out.length > 0 && dist(out[out.length - 1]!, p) < 1e-6) continue;
    const a = out[out.length - 2];
    const b = out[out.length - 1];
    if (a && b && Math.abs(cross(a, b, p)) < 1e-6 && dist(a, p) > dist(a, b)) out.pop();
    out.push(p);
  }
  return out;
}

/** A 45° corner between two points, the way PCB editors draw. */
export function dogleg(a: Point, b: Point): Point[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const diagonal = Math.min(Math.abs(dx), Math.abs(dy));
  if (diagonal < 1e-6 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 1e-6) return [a, b];
  const straight: Point =
    Math.abs(dx) > Math.abs(dy)
      ? [b[0] - Math.sign(dx) * diagonal, a[1]]
      : [a[0], b[1] - Math.sign(dy) * diagonal];
  return [a, straight, b];
}

class Heap {
  private items: [number, number][] = [];

  push(priority: number, value: number) {
    const a = this.items;
    a.push([priority, value]);
    let i = a.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (a[up]![0] <= a[i]![0]) break;
      [a[up], a[i]] = [a[i]!, a[up]!];
      i = up;
    }
  }

  pop(): number | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (!top || !last) return undefined;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let small = i;
        for (const c of [2 * i + 1, 2 * i + 2])
          if (c < a.length && a[c]![0] < a[small]![0]) small = c;
        if (small === i) break;
        [a[small], a[i]] = [a[i]!, a[small]!];
        i = small;
      }
    }
    return top[1];
  }
}
