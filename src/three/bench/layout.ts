/**
 * Where everything goes on the 3D bench: the schematic's grid laid on the
 * table, so the student recognizes the same circuit. Pure geometry in
 * millimetres (x to the right, z towards the student), tested without WebGL.
 */
import type { CircuitDoc } from '../../engine/contract';
import type { ElementView, Px, SchematicModel } from '../../circuit/schematic/model';
import type { Vec3 } from '../types';

/** Schematic pixels to millimetres: one grid unit (10 px) is 8 mm. */
export const SCALE = 0.8;
/** Height of the wires on the table and where they enter a terminal post. */
export const TABLE_Y = 1.4;
export const POST_Y = 7;
export const WIRE_RADIUS = 1.15;
/** Length over which a wire climbs to a post. */
const RAMP = 13;

export interface BenchPost {
  x: number;
  z: number;
  /** Index of the schematic node, for the colour of the knob. */
  node: number;
}

export interface BenchModule {
  view: ElementView;
  x: number;
  z: number;
  /** Rotation about y that takes the local x axis to the a → b direction. */
  angle: number;
  /** Distance between the terminals of a two-terminal part; 0 for the others. */
  span: number;
  /** Terminal positions around the centre of the module (table axes). */
  pins: { name: string; x: number; z: number }[];
}

export interface BenchWire {
  id: string;
  node: number;
  /** Points of the wire, evenly spaced along it. */
  points: Vec3[];
  length: number;
  /** Schematic segments along the wire: index and share of the length. */
  segments: { index: number; from: number; to: number }[];
}

export interface BenchLayout {
  posts: BenchPost[];
  modules: BenchModule[];
  wires: BenchWire[];
}

const key = (x: number, z: number) => `${x.toFixed(2)},${z.toFixed(2)}`;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Small repeatable sideways wander, so laid wires do not look ruled. */
function wander(seed: number, s: number): number {
  return Math.sin(s * 0.055 + seed * 2.1) * 0.7 + Math.sin(s * 0.13 + seed * 5.3) * 0.35;
}

export function benchLayout(model: SchematicModel): BenchLayout {
  const elements = model.elements.filter((v) => v.el.type !== 'ground');
  const xs: number[] = [];
  const ys: number[] = [];
  const extend = ([x, y]: Px) => {
    xs.push(x);
    ys.push(y);
  };
  for (const v of elements) for (const p of v.pins) extend(p.pos);
  for (const w of model.wires) w.points.forEach(extend);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const at = ([x, y]: Px): [number, number] => [(x - cx) * SCALE, (y - cy) * SCALE];

  const posts = new Map<string, BenchPost>();
  const addPost = (p: Px, node: number) => {
    const [x, z] = at(p);
    if (!posts.has(key(x, z))) posts.set(key(x, z), { x, z, node });
  };
  for (const v of elements) for (const p of v.pins) addPost(p.pos, p.node);
  for (const j of model.junctions) {
    const wire = model.wires.find((w) => onPolyline(w.points, j));
    addPost(j, wire?.node ?? -1);
  }

  const modules = elements.map((view): BenchModule => {
    const pins = view.pins.map((p) => ({ name: p.name, at: at(p.pos) }));
    const px = pins.map((p) => p.at[0]);
    const pz = pins.map((p) => p.at[1]);
    const x = (Math.min(...px) + Math.max(...px)) / 2;
    const z = (Math.min(...pz) + Math.max(...pz)) / 2;
    let angle = (-(view.el.rot ?? 0) * Math.PI) / 180;
    let span = 0;
    if (view.two) {
      const [a, b] = [pins[0]!.at, pins[1]!.at];
      angle = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      span = Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    return {
      view,
      x,
      z,
      angle,
      span,
      pins: pins.map((p) => ({ name: p.name, x: p.at[0] - x, z: p.at[1] - z })),
    };
  });

  let segment = 0;
  const wires = model.wires.map((w, i): BenchWire => {
    const path = w.points.map(at);
    const lengths: number[] = [];
    const indexes: number[] = [];
    for (let k = 1; k < path.length; k++) {
      const d = Math.hypot(path[k]![0] - path[k - 1]![0], path[k]![1] - path[k - 1]![1]);
      lengths.push(d);
      // Same rule as the model: segments without length have no index.
      indexes.push(d > 1e-6 ? segment++ : -1);
    }
    const total = lengths.reduce((a, b) => a + b, 0);
    const segments: BenchWire['segments'] = [];
    let run = 0;
    lengths.forEach((d, k) => {
      if (indexes[k]! >= 0)
        segments.push({ index: indexes[k]!, from: run / total, to: (run + d) / total });
      run += d;
    });

    // Distances along the wire where it is held by a post.
    const held: number[] = [];
    for (const post of posts.values()) {
      let s = 0;
      for (let k = 1; k < path.length; k++) {
        const [x0, z0] = path[k - 1]!;
        const [x1, z1] = path[k]!;
        const d = lengths[k - 1]!;
        if (d > 1e-6) {
          const t = ((post.x - x0) * (x1 - x0) + (post.z - z0) * (z1 - z0)) / (d * d);
          const off = Math.hypot(x0 + t * (x1 - x0) - post.x, z0 + t * (z1 - z0) - post.z);
          if (t >= -1e-6 && t <= 1 + 1e-6 && off < 0.01) held.push(s + t * d);
        }
        s += d;
      }
    }

    const count = Math.max(8, Math.ceil(total / 2.5));
    const points: Vec3[] = [];
    for (let n = 0; n <= count; n++) {
      const s = (n / count) * total;
      const [x, z, dx, dz] = pointAt(path, lengths, s);
      const near = held.length ? Math.min(...held.map((h) => Math.abs(h - s))) : Infinity;
      const lift = near < RAMP ? smooth(1 - near / RAMP) : 0;
      const side = wander(i + 1, s) * (1 - lift);
      points.push([x - dz * side, TABLE_Y + (POST_Y - TABLE_Y) * lift, z + dx * side]);
    }
    return { id: w.id, node: w.node, points: roundCorners(points), length: total, segments };
  });

  return { posts: [...posts.values()], modules, wires };
}

/** Two smoothing passes: square corners of the schematic become bends. */
function roundCorners(points: Vec3[]): Vec3[] {
  let out = points;
  for (let pass = 0; pass < 2; pass++) {
    out = out.map((p, i) => {
      const a = out[i - 1];
      const b = out[i + 1];
      if (!a || !b) return p;
      return [0, 1, 2].map((k) => p[k]! * 0.5 + (a[k]! + b[k]!) * 0.25) as Vec3;
    });
  }
  return out;
}

function pointAt(path: [number, number][], lengths: number[], s: number) {
  let rest = s;
  for (let k = 0; k < lengths.length; k++) {
    const d = lengths[k]!;
    if (d <= 1e-6) continue;
    if (rest <= d + 1e-6 || k === lengths.length - 1) {
      const t = Math.min(rest / d, 1);
      const [x0, z0] = path[k]!;
      const [x1, z1] = path[k + 1]!;
      const dx = (x1 - x0) / d;
      const dz = (z1 - z0) / d;
      return [x0 + dx * t * d, z0 + dz * t * d, dx, dz] as const;
    }
    rest -= d;
  }
  return [path[0]![0], path[0]![1], 1, 0] as const;
}

function onPolyline(points: Px[], [x, y]: Px): boolean {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const cross = (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
    if (Math.abs(cross) > 1e-6) continue;
    if (
      x >= Math.min(x0, x1) &&
      x <= Math.max(x0, x1) &&
      y >= Math.min(y0, y1) &&
      y <= Math.max(y0, y1)
    )
      return true;
  }
  return false;
}

export const WIRE_COLORS = {
  positive: '#c4211b',
  common: '#1d1d20',
  phase: '#7a3a1c',
  neutral: '#3f8fd6',
  earth: '#2c9a45',
} as const;
const OTHERS = ['#e3ae12', '#2f8f4a', '#e06a1b', '#e4e2dc', '#7b52b0', '#8a8f96'];

/**
 * Colour of the insulation of each node, as on a real bench: red from the
 * positive pole, black for the common; in mains circuits, the colours of
 * NBR 5410 (light blue neutral, green earth) and a brown phase.
 */
export function nodeColors(doc: CircuitDoc, model: SchematicModel): string[] {
  const colors: (string | undefined)[] = model.nodes.map(() => undefined);
  const paint = (element: string, pin: string, color: string) => {
    const node = model.elements
      .find((v) => v.el.id === element)
      ?.pins.find((p) => p.name === pin)?.node;
    if (node !== undefined && node >= 0) colors[node] ??= color;
  };
  for (const el of doc.elements) {
    if (el.type === 'mains') {
      paint(el.id, 'n', WIRE_COLORS.neutral);
      paint(el.id, 'pe', WIRE_COLORS.earth);
      paint(el.id, 'l', WIRE_COLORS.phase);
    }
  }
  const common = model.nodeIndex.get('GND');
  if (common !== undefined) colors[common] ??= WIRE_COLORS.common;
  for (const el of doc.elements)
    if (['battery', 'dc-voltage', 'dc-current'].includes(el.type))
      paint(el.id, 'a', WIRE_COLORS.positive);
  let next = 0;
  return colors.map((c) => c ?? OTHERS[next++ % OTHERS.length]!);
}
