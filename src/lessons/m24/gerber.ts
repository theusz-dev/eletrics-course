/**
 * Manufacturing files of the study board: Gerber (RS-274X) for copper, mask,
 * silkscreen and outline, Excellon for the drills, a reader for the same
 * subset (so the lesson previews exactly what is in the files) and a
 * store-only zip to download them together.
 */
import {
  DRIVER_BOARD,
  DRIVER_HOLES,
  DRIVER_PADS,
  DRIVER_SLOTS,
  driverSilk,
  GROUND_PLANE,
  PLANE_GAP,
  REFERENCE_TRACKS,
  type Track,
} from '../../three/parts/_driver-board-layout';
import type { Point } from '../../three/pcb/layout';

export const LAYERS = [
  'F_Cu',
  'B_Cu',
  'F_Mask',
  'B_Mask',
  'F_Silkscreen',
  'Edge_Cuts',
  'Drill',
] as const;
export type LayerId = (typeof LAYERS)[number];

export const LAYER_INFO: Record<LayerId, { file: string; label: string; color: string }> = {
  F_Cu: { file: 'modulo-rele-F_Cu.gtl', label: 'Cobre de cima', color: '#e0964f' },
  B_Cu: { file: 'modulo-rele-B_Cu.gbl', label: 'Cobre de baixo', color: '#4f8fe0' },
  F_Mask: { file: 'modulo-rele-F_Mask.gts', label: 'Máscara de cima', color: '#2fbf71' },
  B_Mask: { file: 'modulo-rele-B_Mask.gbs', label: 'Máscara de baixo', color: '#1f8a8a' },
  F_Silkscreen: { file: 'modulo-rele-F_Silkscreen.gto', label: 'Serigrafia', color: '#f4f4ef' },
  Edge_Cuts: { file: 'modulo-rele-Edge_Cuts.gm1', label: 'Contorno e fendas', color: '#ffd23f' },
  Drill: { file: 'modulo-rele.drl', label: 'Furação', color: '#ff5d8f' },
};

export type Defect = 'nenhum' | 'sem-fendas' | 'sem-mascara' | 'furos-faltando';

export type GerberFiles = Record<LayerId, string>;

const H = DRIVER_BOARD.height;

/* ------------------------------------------------------------ writing -- */

/** Format 4.6, millimetres; Gerber's y axis points up. */
const num = (v: number) => String(Math.round(v * 1e6));
const xy = ([x, y]: Point) => `X${num(x)}Y${num(H - y)}`;
const fixed = (v: number) => v.toFixed(3);

class Gerber {
  private apertures = new Map<string, number>();
  private body: string[] = [];
  private current = 0;

  private use(definition: string) {
    let code = this.apertures.get(definition);
    if (code === undefined) {
      code = 10 + this.apertures.size;
      this.apertures.set(definition, code);
    }
    if (code !== this.current) this.body.push(`D${code}*`);
    this.current = code;
  }

  flash(at: Point, size: number, square = false) {
    this.use(square ? `R,${fixed(size)}X${fixed(size)}` : `C,${fixed(size)}`);
    this.body.push(`${xy(at)}D03*`);
  }

  draw(points: Point[], width: number) {
    this.use(`C,${fixed(width)}`);
    this.body.push(`${xy(points[0]!)}D02*`);
    for (const p of points.slice(1)) this.body.push(`${xy(p)}D01*`);
  }

  region(points: Point[]) {
    this.body.push('G36*', `${xy(points[0]!)}D02*`);
    for (const p of [...points.slice(1), points[0]!]) this.body.push(`${xy(p)}D01*`);
    this.body.push('G37*');
  }

  polarity(dark: boolean) {
    this.body.push(dark ? '%LPD*%' : '%LPC*%');
  }

  text(fileFunction: string): string {
    return [
      `%TF.FileFunction,${fileFunction}*%`,
      '%FSLAX46Y46*%',
      '%MOMM*%',
      ...[...this.apertures].map(([definition, code]) => `%ADD${code}${definition}*%`),
      'G01*',
      '%LPD*%',
      ...this.body,
      'M02*',
      '',
    ].join('\n');
  }
}

function copperTop(tracks: Track[]): string {
  const g = new Gerber();
  for (const t of tracks) g.draw(t.points, t.width);
  for (const p of DRIVER_PADS) g.flash(p.at, p.size, p.shape === 'square');
  return g.text('Copper,L1,Top');
}

function copperBottom(plane: boolean): string {
  const g = new Gerber();
  if (plane) {
    g.region(GROUND_PLANE);
    g.polarity(false);
    for (const p of DRIVER_PADS.filter((x) => x.net !== 'GND'))
      g.flash(p.at, p.size + PLANE_GAP * 2, p.shape === 'square');
    for (const h of DRIVER_HOLES) g.flash(h.at, h.drill + PLANE_GAP * 3);
    g.polarity(true);
  }
  for (const p of DRIVER_PADS) g.flash(p.at, p.size, p.shape === 'square');
  return g.text('Copper,L2,Bot');
}

/** Openings in the mask: the Gerber lists where there is NO paint. */
function mask(side: 'Top' | 'Bot', empty: boolean): string {
  const g = new Gerber();
  if (!empty) {
    for (const p of DRIVER_PADS) g.flash(p.at, p.size + 0.1, p.shape === 'square');
    for (const h of DRIVER_HOLES) g.flash(h.at, h.drill + 0.5);
  }
  return g.text(`Soldermask,${side}`);
}

function silk(): string {
  const g = new Gerber();
  for (const s of driverSilk()) g.draw(s.points, Math.max(s.width, 0.15));
  return g.text('Legend,Top');
}

function arc([cx, cy]: Point, r: number, from: number, to: number): Point[] {
  return Array.from({ length: 9 }, (_, i) => {
    const a = from + ((to - from) * i) / 8;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function outline(slots: boolean): string {
  const g = new Gerber();
  const { width: W } = DRIVER_BOARD;
  const r = 2;
  const q = Math.PI / 2;
  const path = [
    ...arc([r, r], r, 2 * q, 3 * q),
    ...arc([W - r, r], r, 3 * q, 4 * q),
    ...arc([W - r, H - r], r, 0, q),
    ...arc([r, H - r], r, q, 2 * q),
  ];
  g.draw([...path, path[0]!], 0.1);
  if (slots)
    for (const s of DRIVER_SLOTS) {
      // The slots are horizontal.
      const half = s.width / 2;
      const loop = [...arc(s.to, half, -q, q), ...arc(s.from, half, q, 3 * q)];
      g.draw([...loop, loop[0]!], 0.1);
    }
  return g.text('Profile,NP');
}

function drill(missing: boolean): string {
  const holes = [
    ...DRIVER_PADS.map((p) => ({ at: p.at, d: p.drill })),
    ...DRIVER_HOLES.map((h) => ({ at: h.at, d: h.drill })),
  ].filter((h) => !missing || h.d < 3);
  const sizes = [...new Set(holes.map((h) => h.d))].sort((a, b) => a - b);
  const out = ['M48', 'METRIC', ...sizes.map((d, i) => `T${i + 1}C${fixed(d)}`), '%', 'G90', 'G05'];
  sizes.forEach((d, i) => {
    out.push(`T${i + 1}`);
    for (const h of holes.filter((x) => x.d === d))
      out.push(`X${fixed(h.at[0])}Y${fixed(H - h.at[1])}`);
  });
  out.push('M30', '');
  return out.join('\n');
}

export function gerberFiles({
  tracks = REFERENCE_TRACKS,
  plane = true,
  defect = 'nenhum' as Defect,
}: { tracks?: Track[]; plane?: boolean; defect?: Defect } = {}): GerberFiles {
  return {
    F_Cu: copperTop(tracks),
    B_Cu: copperBottom(plane),
    F_Mask: mask('Top', defect === 'sem-mascara'),
    B_Mask: mask('Bot', false),
    F_Silkscreen: silk(),
    Edge_Cuts: outline(defect !== 'sem-fendas'),
    Drill: drill(defect === 'furos-faltando'),
  };
}

/* ------------------------------------------------------------ reading -- */

/** Shapes in board coordinates (y down), in drawing order. */
export type Shape =
  | { kind: 'circle'; at: Point; d: number; dark: boolean }
  | { kind: 'rect'; at: Point; size: Point; dark: boolean }
  | { kind: 'line'; points: Point[]; width: number; dark: boolean }
  | { kind: 'region'; points: Point[]; dark: boolean };

export function parseGerber(text: string): Shape[] {
  const apertures = new Map<string, { round: boolean; a: number; b: number }>();
  const out: Shape[] = [];
  let current: { round: boolean; a: number; b: number } | undefined;
  let dark = true;
  let pen: Point = [0, 0];
  let region: Point[] | null = null;
  let line: (Shape & { kind: 'line' }) | null = null;
  for (const raw of text.split('\n')) {
    const s = raw.trim();
    let m: RegExpExecArray | null;
    if ((m = /^%ADD(\d+)([CR]),([\d.]+)(?:X([\d.]+))?\*%$/.exec(s))) {
      apertures.set(m[1]!, { round: m[2] === 'C', a: Number(m[3]), b: Number(m[4] ?? m[3]) });
    } else if (s === '%LPD*%' || s === '%LPC*%') {
      dark = s === '%LPD*%';
      line = null;
    } else if (s === 'G36*') {
      region = [];
      line = null;
    } else if (s === 'G37*') {
      if (region) out.push({ kind: 'region', points: region, dark });
      region = null;
    } else if ((m = /^D(\d+)\*$/.exec(s))) {
      current = apertures.get(m[1]!);
      line = null;
    } else if ((m = /^X(-?\d+)Y(-?\d+)D0([123])\*$/.exec(s))) {
      const at: Point = [Number(m[1]) / 1e6, H - Number(m[2]) / 1e6];
      const op = m[3];
      if (region) {
        if (op === '2') region = [at];
        else region.push(at);
      } else if (op === '3' && current) {
        out.push(
          current.round
            ? { kind: 'circle', at, d: current.a, dark }
            : { kind: 'rect', at, size: [current.a, current.b], dark },
        );
        line = null;
      } else if (op === '1' && current) {
        if (!line) {
          line = { kind: 'line', points: [pen], width: current.a, dark };
          out.push(line);
        }
        line.points.push(at);
      } else line = null;
      pen = at;
    }
  }
  return out;
}

export interface Hole {
  at: Point;
  d: number;
}

export function parseDrill(text: string): Hole[] {
  const tools = new Map<string, number>();
  const out: Hole[] = [];
  let d = 0;
  for (const raw of text.split('\n')) {
    const s = raw.trim();
    let m: RegExpExecArray | null;
    if ((m = /^T(\d+)C([\d.]+)$/.exec(s))) tools.set(m[1]!, Number(m[2]));
    else if ((m = /^T(\d+)$/.exec(s))) d = tools.get(m[1]!) ?? 0;
    else if ((m = /^X([\d.]+)Y([\d.]+)$/.exec(s)))
      out.push({ at: [Number(m[1]), H - Number(m[2])], d });
  }
  return out;
}

/* ---------------------------------------------------------------- zip -- */

function crc32(data: Uint8Array): number {
  let c = ~0;
  for (const byte of data) {
    c ^= byte;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

/** A zip without compression (every tool opens it). */
export function zip(files: { name: string; content: string }[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const local: number[] = [];
  const central: number[] = [];
  const le = (out: number[], value: number, bytes: number) => {
    for (let i = 0; i < bytes; i++) out.push((value >>> (8 * i)) & 0xff);
  };
  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const offset = local.length;
    // Version, flags, method, time, date (1 Jan 1980), CRC, sizes, name length.
    const shared: [number, number][] = [
      [20, 2],
      [0x0800, 2],
      [0, 2],
      [0, 2],
      [0x21, 2],
      [crc32(data), 4],
      [data.length, 4],
      [data.length, 4],
      [name.length, 2],
      [0, 2],
    ];
    le(local, 0x04034b50, 4);
    for (const [v, n] of shared) le(local, v, n);
    local.push(...name, ...data);
    le(central, 0x02014b50, 4);
    le(central, 20, 2);
    for (const [v, n] of shared) le(central, v, n);
    // Comment length, disk, attributes, offset of the local header.
    le(central, 0, 2);
    le(central, 0, 2);
    le(central, 0, 2);
    le(central, 0, 4);
    le(central, offset, 4);
    central.push(...name);
  }
  const end: number[] = [];
  le(end, 0x06054b50, 4);
  le(end, 0, 4);
  le(end, files.length, 2);
  le(end, files.length, 2);
  le(end, central.length, 4);
  le(end, local.length, 4);
  le(end, 0, 2);
  return new Uint8Array([...local, ...central, ...end]);
}
