/**
 * Layout of the study board of module 24 (`relay-driver-board.tsx`), shared
 * with the lessons that route it, check it and turn it into Gerber files: a
 * 62 × 40 mm double-sided FR-4 relay module. A 3-way terminal block brings
 * 5 V, the command signal and GND; R1 and Q1 drive a 5 V relay with its
 * freewheeling diode; the contacts leave through a second terminal block.
 *
 * Everything the coil side touches is the "command" side and everything the
 * contacts touch is the "load" side: the load may be on the mains, so the
 * two sides keep an isolation distance and two milled slots separate the
 * relay's common pin from the coil pins.
 *
 * Coordinates are layout millimetres (origin at the top-left corner, y down),
 * like `pcb/layout.ts`.
 */
import type { PcbLayout, PcbPad, PcbSilk, PcbTrace, Point } from '../pcb/layout';
import type { BoardSlot } from './_gate-board';
import { localPoint } from './_timer-board-layout';
import { RELAY_PINS } from './relay';
import { strokeText } from './_stroke-font';

export const DRIVER_BOARD = { width: 62, height: 40, thickness: 1.6 };

export const NETS = ['VCC', 'SIN', 'BASE', 'COL', 'LED', 'GND', 'COM', 'NA', 'NF'] as const;
export type NetId = (typeof NETS)[number];

/** Nets on the relay contacts: the load may be on the mains. */
export const LOAD_NETS: readonly NetId[] = ['COM', 'NA', 'NF'];
export const isLoadNet = (net: NetId) => LOAD_NETS.includes(net);

export interface DriverPart {
  ref: string;
  /** What it is, in pt-BR. */
  name: string;
  at: Point;
  /** Degrees, counter-clockwise from the top. */
  deg: number;
  /** Outline on the board, after the rotation. */
  size: Point;
  round?: boolean;
  /** Height of the body top above the board (annotations). */
  height: number;
  /** Where the reference is printed. */
  label: Point;
}

export const DRIVER_PARTS: DriverPart[] = [
  {
    ref: 'J1',
    name: 'Borne de entrada: 5 V, sinal e GND',
    at: [4.3, 20],
    deg: -90,
    size: [7.6, 15.3],
    height: 10,
    label: [9.9, 11.2],
  },
  {
    ref: 'C1',
    name: 'Capacitor eletrolítico de 100 µF, 25 V',
    at: [13, 7],
    deg: 0,
    size: [6.3, 6.3],
    round: true,
    height: 11.5,
    label: [18.2, 7],
  },
  {
    ref: 'R1',
    name: 'Resistor de 1 kΩ da base',
    at: [16, 20],
    deg: 0,
    size: [6.6, 2.4],
    height: 3.6,
    label: [16, 17.6],
  },
  {
    ref: 'R2',
    name: 'Resistor de 1 kΩ do LED',
    at: [11, 27],
    deg: -90,
    size: [2.4, 6.6],
    height: 3.6,
    label: [8.7, 29.4],
  },
  {
    ref: 'LD1',
    name: 'LED verde: comando ligado',
    at: [16.5, 33],
    deg: 180,
    size: [3.6, 3.6],
    round: true,
    height: 6,
    label: [16.5, 36.4],
  },
  {
    ref: 'Q1',
    name: 'Transistor BC337',
    at: [18.5, 27],
    deg: 180,
    size: [5, 4],
    height: 6.5,
    label: [18.5, 29.9],
  },
  {
    ref: 'D1',
    name: 'Diodo de roda livre 1N4148',
    at: [25.5, 20],
    deg: 90,
    size: [2, 4.4],
    height: 2.6,
    label: [23.4, 18.6],
  },
  {
    ref: 'K1',
    name: 'Relé de 5 V, contatos de 10 A',
    at: [38, 20],
    deg: 0,
    size: [19.4, 16],
    height: 15.4,
    label: [38, 10],
  },
  {
    ref: 'J2',
    name: 'Borne de saída: NA, C e NF',
    at: [57.7, 20],
    deg: 90,
    size: [7.6, 15.3],
    height: 10,
    label: [57.7, 10.6],
  },
];

export const driverPart = (ref: string): DriverPart =>
  DRIVER_PARTS.find((p) => p.ref === ref) ?? DRIVER_PARTS[0]!;

export interface DriverPad extends PcbPad {
  id: string;
  size: number;
  drill: number;
  net: NetId;
}

function pads(): DriverPad[] {
  const out: DriverPad[] = [];
  const add = (
    ref: string,
    locals: readonly (readonly [number, number])[],
    nets: NetId[],
    drill: number,
    size: number,
    square = true,
  ) => {
    const { at, deg } = driverPart(ref);
    locals.forEach((local, i) => {
      const [x, y] = localPoint(at, deg, local);
      out.push({
        id: `${ref}.${i + 1}`,
        at: [Math.round(x * 100) / 100, Math.round(y * 100) / 100],
        drill,
        size,
        net: nets[i]!,
        solder: true,
        ...(square && i === 0 ? { shape: 'square' as const } : {}),
      });
    });
  };
  const ways = [-5.08, 0, 5.08].map((x) => [x, -1.75] as const);
  add('J1', ways, ['VCC', 'SIN', 'GND'], 1.3, 2.6);
  add(
    'C1',
    [
      [1.25, 0],
      [-1.25, 0],
    ],
    ['VCC', 'GND'],
    0.9,
    1.7,
  );
  const axial = [
    [-5.08, 0],
    [5.08, 0],
  ] as const;
  add('R1', axial, ['SIN', 'BASE'], 0.9, 1.8, false);
  add('R2', axial, ['SIN', 'LED'], 0.9, 1.8, false);
  add(
    'LD1',
    [
      [1.27, 0],
      [-1.27, 0],
    ],
    ['LED', 'GND'],
    0.8,
    1.6,
  );
  add(
    'Q1',
    [
      [-2.54, 0],
      [0, 0],
      [2.54, 0],
    ],
    ['COL', 'BASE', 'GND'],
    0.8,
    1.6,
    false,
  );
  add(
    'D1',
    [
      [3.81, 0],
      [-3.81, 0],
    ],
    ['VCC', 'COL'],
    0.9,
    1.8,
  );
  add(
    'K1',
    [RELAY_PINS.coil2, RELAY_PINS.coil1, RELAY_PINS.com, RELAY_PINS.no, RELAY_PINS.nc],
    ['VCC', 'COL', 'COM', 'NA', 'NF'],
    1.3,
    2.6,
    false,
  );
  add('J2', ways, ['NF', 'COM', 'NA'], 1.3, 2.6);
  return out;
}

export const DRIVER_PADS: DriverPad[] = pads();

export const driverPad = (id: string): DriverPad | undefined =>
  DRIVER_PADS.find((p) => p.id === id);

export const DRIVER_HOLES: { at: Point; drill: number }[] = [
  { at: [3.5, 3.5], drill: 3.2 },
  { at: [58.5, 3.5], drill: 3.2 },
  { at: [3.5, 36.5], drill: 3.2 },
  { at: [58.5, 36.5], drill: 3.2 },
];

/** Slots between the relay's common pin and the two coil pins. */
export const DRIVER_SLOTS: BoardSlot[] = [
  { from: [29, 16.4], to: [35.5, 16.4], width: 1 },
  { from: [29, 23.6], to: [35.5, 23.6], width: 1 },
];

/** Ground plane on the bottom: only under the command side. */
export const GROUND_PLANE: Point[] = [
  [0.8, 0.8],
  [26, 0.8],
  [26, 39.2],
  [0.8, 39.2],
];
export const PLANE_GAP = 0.5;

/** One routed trace on the top side. */
export interface Track {
  net: NetId;
  width: number;
  points: Point[];
}

/** The routing the course considers good: the one that goes to manufacturing. */
export const REFERENCE_TRACKS: Track[] = [
  track('VCC', 0.8, [6.05, 14.92], [6.05, 8], [9.55, 4.5], [11.75, 4.5], [14.25, 7]),
  track('VCC', 0.8, [6.05, 14.92], [24.23, 14.92], [25.5, 16.19]),
  track('VCC', 0.8, [24.23, 14.92], [25.15, 14], [33, 14]),
  track('SIN', 0.4, [6.05, 20], [10.92, 20], [11, 21.92]),
  track('BASE', 0.4, [21.08, 20], [21.08, 23.5], [18.5, 26.08], [18.5, 27]),
  track('COL', 0.8, [21.04, 27], [24.23, 23.81], [25.5, 23.81]),
  track('COL', 0.8, [25.5, 23.81], [27.69, 26], [33, 26]),
  track('LED', 0.4, [11, 32.08], [11.92, 33], [15.23, 33]),
  track('COM', 3, [30.6, 20], [55.95, 20]),
  track('NA', 3, [45.8, 14], [55.03, 14], [55.95, 14.92]),
  track('NF', 3, [45.8, 26], [55.03, 26], [55.95, 25.08]),
];

function track(net: NetId, width: number, ...points: Point[]): Track {
  return { net, width, points };
}

/** `VCC:0.8:6.05,14.92;10,14.92|…`: the traces as a plain string (a part prop). */
export const encodeTracks = (tracks: Track[]): string =>
  tracks
    .map((t) => `${t.net}:${t.width}:${t.points.map(([x, y]) => `${x},${y}`).join(';')}`)
    .join('|');

export function decodeTracks(text: string): Track[] {
  return text.split('|').flatMap((item) => {
    const [net, width, list] = item.split(':');
    const points = (list ?? '')
      .split(';')
      .map((p) => p.split(',').map(Number) as Point)
      .filter((p) => p.length === 2 && p.every(Number.isFinite));
    if (!NETS.includes(net as NetId) || !(Number(width) > 0) || points.length < 2) return [];
    return [{ net: net as NetId, width: Number(width), points }];
  });
}

/** Silkscreen as strokes: the same lines go to the 3D board and to the Gerber file. */
export function driverSilk(): { points: Point[]; width: number }[] {
  const out: { points: Point[]; width: number }[] = [];
  const text = (at: Point, value: string, size: number) => {
    for (const points of strokeText(value, at, size)) out.push({ points, width: size * 0.14 });
  };
  const box = ([x, y]: Point, [w, h]: Point) =>
    out.push({
      points: [
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
        [x - w / 2, y - h / 2],
      ],
      width: 0.15,
    });
  for (const p of DRIVER_PARTS) {
    text(p.label, p.ref, 1.3);
    if (p.round) {
      const r = p.size[0] / 2 + 0.2;
      out.push({
        points: Array.from({ length: 33 }, (_, i) => {
          const a = (i / 32) * Math.PI * 2;
          return [p.at[0] + r * Math.cos(a), p.at[1] + r * Math.sin(a)] as Point;
        }),
        width: 0.15,
      });
    } else box(p.at, p.size);
  }
  text([10.2, 13.2], '5V', 1.1);
  text([9.9, 18], 'SIN', 1.1);
  text([9.9, 25.1], 'GND', 1.1);
  text([51.8, 11.4], 'NA', 1.3);
  text([51.8, 17.2], 'C', 1.3);
  text([51.8, 28.8], 'NF', 1.3);
  text([15.3, 9.6], '+', 1.1);
  text([40, 32], 'MODULO DE RELE 5V', 1.6);
  text([40, 35], 'PLACA DE ESTUDO', 1.2);
  // Bar on the cathode of D1.
  out.push({
    points: [
      [24.5, 18.6],
      [26.5, 18.6],
    ],
    width: 0.3,
  });
  // Border between the command side and the load side.
  for (const [a, b] of [
    [1.5, 8.6],
    [31, 38.5],
  ] as const)
    for (let y = a; y < b; y += 1.6)
      out.push({
        points: [
          [27.6, y],
          [27.6, Math.min(y + 0.9, b)],
        ],
        width: 0.2,
      });
  return out;
}

export interface DriverLayoutOptions {
  tracks?: Track[];
  plane?: boolean;
  /** Pads get their solder fillets (an assembled board). */
  soldered?: boolean;
}

export function driverBoardLayout({
  tracks = REFERENCE_TRACKS,
  plane = true,
  soldered = true,
}: DriverLayoutOptions = {}): PcbLayout {
  const traces: PcbTrace[] = tracks.map((t) => ({ points: t.points, width: t.width, net: t.net }));
  const silk: PcbSilk[] = driverSilk().map((s) => ({ kind: 'line', ...s }));
  return {
    ...DRIVER_BOARD,
    corner: 2,
    copper: 'both',
    mask: 'verde',
    finish: 'hasl',
    pads: DRIVER_PADS.map((p) => ({ ...p, solder: soldered })),
    traces,
    holes: DRIVER_HOLES,
    pours: plane
      ? [{ outline: GROUND_PLANE, side: 'bottom', net: 'GND', clearance: PLANE_GAP }]
      : [],
    silk,
  };
}
