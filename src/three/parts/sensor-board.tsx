/**
 * The sensor board of module 39 (hardware para firmware): 50 × 35 mm, green
 * mask, ENIG finish. Cortex-M4 in LQFP-48 (7 × 7 mm, 0,5 mm pitch, JEDEC
 * MS-026), USB-C, 3,3 V regulator in SOT-23, 8 MHz crystal in a 5 × 3,2 mm
 * can, temperature and humidity sensor (DFN, 2,5 × 2,5 mm) behind a milled
 * slot that keeps the heat of the board away, SWD and serial headers, RESET
 * and USER buttons and a LED. Same parts and names as the schematic in
 * `src/lessons/m39/esquema.ts`. No real board is copied.
 *
 * `block` circles one functional block; `probe` puts the test leads on a test
 * point; `cable` plugs the debug probe or the serial adapter; `fault` shows a
 * defect one can see on the board.
 */
import { Anchor } from '../core/view';
import { GlowSprite } from '../fx/glow';
import { Smoke } from '../fx/Smoke';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import {
  boardPoint,
  type PcbLayout,
  type PcbPad,
  type PcbSilk,
  type PcbTrace,
  type Point,
} from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { BoardProbes, FocusRings, HeaderCable } from './_board-bench';
import { BakeBlock, BakeLayer, BakePart, BatchRoot } from './_gate-batch';
import { ChipParts, pinRow, SmdLed, SMD_LED_TOP, Sot23, type ChipItem } from './_mcu-parts';
import IcQfp from './ic-qfp';
import { LED_COLORS } from './led';
import PinHeader from './pin-header';
import TactileButton from './tactile-button';
import UsbCReceptacle from './usb-c-receptacle';

export type SensorBlock =
  'nenhum' | 'alimentacao' | 'reset' | 'clock' | 'boot' | 'depuracao' | 'perifericos';
export type SensorPoint =
  'nenhum' | 'vbus' | '3v3' | 'vdda' | 'boot0' | 'osc' | 'sda' | 'scl' | 'led';
export type SensorCable = 'nenhum' | 'fonte' | 'swd' | 'serial';
export type SensorFault = 'nenhum' | 'ponte' | 'queimada' | 'sem-pullups' | 'led-invertido';

export interface SensorBoardProps {
  block?: SensorBlock;
  probe?: SensorPoint;
  cable?: SensorCable;
  fault?: SensorFault;
  /** Brightness of the LED on PA5, 0 to 1. */
  led?: number;
}

const W = 50;
const H = 35;
const T = 1.6;
const BASE = 3;

const U1: Point = [25.5, 16.5];
const U2: Point = [11.6, 16.5];
const U3: Point = [36.5, 5];
const J1: Point = [3, 16.5];
const J2: Point = [45.5, 11];
const J3: Point = [45.5, 23.5];
const Y1: Point = [18, 25];
const SW1: Point = [8.5, 27.5];
const SW2: Point = [38.5, 29];
const D1: Point = [31, 27];
const TP: Record<string, Point> = {
  '3v3': [16.5, 8.5],
  vdda: [20, 8.5],
  gnd: [23.5, 31.5],
  vbus: [9, 7.5],
};

interface Chip {
  ref: string;
  at: Point;
  deg?: number;
  kind: 'r' | 'c';
  size?: '0603' | '0805';
}
const CHIPS: Chip[] = [
  { ref: 'C1', at: [9, 11], kind: 'c', size: '0805' },
  { ref: 'C2', at: [14, 12.2], deg: 90, kind: 'c', size: '0805' },
  { ref: 'FB1', at: [16.8, 12.2], deg: 90, kind: 'r' },
  { ref: 'C7', at: [18.9, 12.2], deg: 90, kind: 'c' },
  { ref: 'C3', at: [24, 10.2], kind: 'c' },
  { ref: 'C4', at: [31.8, 14], deg: 90, kind: 'c' },
  { ref: 'C5', at: [28.5, 22.8], kind: 'c' },
  { ref: 'C6', at: [19, 17], deg: 90, kind: 'c' },
  { ref: 'R1', at: [14.5, 20.6], deg: 90, kind: 'r' },
  { ref: 'C8', at: [16.6, 20.6], deg: 90, kind: 'c' },
  { ref: 'C9', at: [15.8, 29], kind: 'c' },
  { ref: 'C10', at: [20.2, 29], kind: 'c' },
  { ref: 'R2', at: [32.4, 20.4], deg: 90, kind: 'r' },
  { ref: 'R3', at: [32.4, 10], deg: 90, kind: 'r' },
  { ref: 'R4', at: [34.6, 10], deg: 90, kind: 'r' },
  { ref: 'R5', at: [27, 27], kind: 'r' },
  { ref: 'R6', at: [38.4, 22.6], kind: 'r' },
];
const chip = (ref: string) => CHIPS.find((c) => c.ref === ref)!.at;

const smd = (at: Point, deg: number, list: [number, number, number, number][]): PcbPad[] => {
  const a = (deg * Math.PI) / 180;
  return list.map(([x, y, w, h]) => ({
    at: [
      at[0] + x * Math.cos(a) + y * Math.sin(a),
      at[1] - x * Math.sin(a) + y * Math.cos(a),
    ] as Point,
    size: [w, h] as Point,
    rotation: deg,
    shape: 'rect' as const,
  }));
};
/** Pin k (0 to 11) of a side of U1: centre of its pad. */
const mcu = (side: 'l' | 'r' | 't' | 'b', k: number): Point => {
  const t = (k - 5.5) * 0.5;
  const d = 4.25;
  if (side === 'l') return [U1[0] - d, U1[1] + t];
  if (side === 'r') return [U1[0] + d, U1[1] + t];
  return [U1[0] + t, U1[1] + (side === 't' ? -d : d)];
};
const j2 = (k: number): Point => [J2[0], J2[1] + (k - 2) * 2.54];
const j3 = (k: number): Point => [J3[0], J3[1] + (k - 1) * 2.54];

function layout(): PcbLayout {
  const pads: PcbPad[] = [
    ...(['l', 'r', 't', 'b'] as const).flatMap((s) =>
      Array.from({ length: 12 }, (_, k): PcbPad => ({
        at: mcu(s, k),
        size: s === 'l' || s === 'r' ? [1.4, 0.28] : [0.28, 1.4],
        shape: 'rect',
      })),
    ),
    ...smd(U2, 90, [
      [-0.95, 1.05, 0.8, 0.9],
      [0.95, 1.05, 0.8, 0.9],
      [0, -1.05, 0.8, 0.9],
    ]),
    ...smd(
      U3,
      0,
      [-1, 1].flatMap((s) =>
        pinRow(4, 0.5).map((x): [number, number, number, number] => [x, s * 1.3, 0.25, 0.7]),
      ),
    ),
    ...smd(Y1, 0, [
      [-2.1, 0, 1.3, 2.6],
      [2.1, 0, 1.3, 2.6],
    ]),
    ...smd(D1, 0, [
      [-0.9, 0, 0.9, 1.3],
      [0.9, 0, 0.9, 1.3],
    ]),
    ...smd(
      [J1[0] + 4.1, J1[1]],
      0,
      pinRow(12, 0.5).map((z): [number, number, number, number] => [0, z, 1.1, 0.3]),
    ),
    ...[-2, 2].flatMap((sx) =>
      [-4.4, 4.4].map((sz): PcbPad => ({
        at: [J1[0] + sx, J1[1] + sz],
        drill: 0.7,
        size: [1.8, 1.1],
        shape: 'oval',
      })),
    ),
    ...[SW1, SW2].flatMap((at) =>
      [-1, 1].flatMap((sx) =>
        [-1, 1].map((sz): PcbPad => ({
          at: [at[0] + sx * 3.25, at[1] + sz * 2.25],
          drill: 1,
          size: 1.8,
        })),
      ),
    ),
    ...[0, 1, 2, 3, 4].map((k): PcbPad => ({
      at: j2(k),
      drill: 0.9,
      size: 1.6,
      ...(k === 0 ? { shape: 'square' as const } : {}),
      ...(k === 4 ? { net: 'GND' } : {}),
    })),
    ...[0, 1, 2].map((k): PcbPad => ({
      at: j3(k),
      drill: 0.9,
      size: 1.6,
      ...(k === 0 ? { shape: 'square' as const } : {}),
      ...(k === 2 ? { net: 'GND' } : {}),
    })),
    ...Object.entries(TP).map(([k, at]): PcbPad => ({
      at,
      size: 1.6,
      shape: 'round',
      ...(k === 'gnd' ? { net: 'GND' } : {}),
    })),
    ...CHIPS.flatMap((c) => {
      const [x, w, h] = c.size === '0805' ? [0.95, 1, 1.4] : [0.8, 0.9, 0.95];
      return smd(c.at, c.deg ?? 0, [
        [-x, 0, w, h],
        [x, 0, w, h],
      ]);
    }),
  ];

  const traces: PcbTrace[] = [];
  const t = (width: number, ...points: Point[]) => traces.push({ points, width });
  // 5 V from the connector to the regulator, 3,3 V out of it and around the board.
  t(0.8, [7.1, 14.3], [8.05, 13.4], [8.05, 11]);
  t(0.8, [8.05, 11], [8.05, 8.4], TP.vbus!);
  t(0.7, [8.05, 13.4], [9.6, 14.9], [10.6, 15.5]);
  t(0.7, [12.65, 16.5], [14, 15.1], [14, 13.15]);
  t(0.6, [14, 13.15], [16.8, 13.0]);
  t(0.5, [14, 11.25], [15.2, 9.8], [16.5, 8.5], [18, 7], [30.6, 7], [32.4, 8.8], [32.4, 9.2]);
  t(0.4, [32.4, 9.2], [34.6, 9.2]);
  t(0.4, [30.6, 7], [33, 4.6], [35.7, 3.7]);
  t(0.4, [33, 4.6], [33, 2], [43.4, 2], [45.5, 4.1], j2(0));
  // Filtered supply of the converter: FB1, C7, TP2, VDDA.
  t(0.35, [16.8, 11.4], [18.9, 11.4], [20, 10.3], TP.vdda!);
  t(0.3, [18.9, 11.4], [20, 12.5], [20, 15.75], mcu('l', 4));
  // Reset: button, pull-up and capacitor, to NRST and to the debug header.
  t(0.25, [11.75, 25.25], [14.5, 22.5], [14.5, 21.4], [16.6, 21.4], [18.4, 19.6], mcu('l', 9));
  // Crystal and its load capacitors.
  t(0.25, [15.9, 25], [15.9, 22.9], [19.3, 20], [20.1, 19.25], mcu('l', 11));
  t(0.25, [20.1, 25], [21.7, 23.4], [22.75, 22.3], mcu('b', 0));
  t(0.25, [15.9, 25], [15, 26], [15, 29]);
  t(0.25, [20.1, 25], [21, 26], [21, 29]);
  // Boot.
  t(0.25, mcu('r', 11), [31.2, 19.25], [32.4, 19.6]);
  // I2C, with the pull-ups on the way to the sensor.
  t(0.22, mcu('t', 10), [27.75, 11.2], [28.9, 10.8], [32.4, 10.8], [34.2, 8], [36.25, 6.3]);
  t(
    0.22,
    mcu('t', 11),
    [28.25, 11.9],
    [28.8, 11.5],
    [34, 11.5],
    [34.6, 10.8],
    [36.75, 8.6],
    [36.75, 6.3],
  );
  // SWD and serial.
  t(0.22, mcu('r', 1), [34, 14], [41, 7], [44, 7], j2(1));
  t(0.22, mcu('r', 2), [34.4, 14.5], [39.5, 11], j2(2));
  t(0.22, mcu('r', 3), [35, 15], [42, 15], [45.5, 13.54]);
  t(0.22, mcu('r', 6), [37, 16.75], [41.2, 20.96], j3(0));
  t(0.22, mcu('r', 7), [35.8, 17.25], [42, 23.5], j3(1));
  // LED and USER button.
  t(0.25, mcu('b', 4), [24.75, 24.6], [26.2, 26], [26.2, 27]);
  t(0.25, [27.8, 27], [30.1, 27]);
  t(0.25, mcu('b', 7), [26.25, 22], [28, 24.6], [34, 24.6], [35.25, 25.5], [35.25, 26.75]);
  t(0.25, [35.25, 26.75], [35.25, 24], [37.6, 22.6]);

  const text = (at: Point, value: string, size = 0.85): PcbSilk => ({
    kind: 'text',
    at,
    text: value,
    size,
  });
  const silk: PcbSilk[] = [
    text([25.4, 31.5], 'GND', 0.8),
    text([16.5, 6.9], '3V3', 0.85),
    text([20, 6.9], 'VDDA', 0.8),
    text([9, 5.9], '5V', 0.85),
    text([30.6, 11.9], 'U1', 0.9),
    text([11.6, 19.1], 'U2'),
    text([39.6, 4.4], 'U3'),
    text([18, 22.3], 'Y1 8M', 0.8),
    text([8.5, 23], 'RESET', 0.9),
    text([38.5, 33.6], 'USER', 0.9),
    text([31, 25.4], 'D1', 0.8),
    text([11.6, 11], 'C1', 0.75),
    text([14, 10.2], 'C2', 0.75),
    text([17.6, 10], 'FB1', 0.7),
    text([24, 9], 'C3', 0.7),
    text([15.8, 30.4], 'C9', 0.7),
    text([20.2, 30.4], 'C10', 0.7),
    text([12.9, 21.2], 'R1', 0.7),
    text([34, 20.4], 'R2', 0.75),
    text([30.9, 9.4], 'R3', 0.7),
    text([36.1, 10.4], 'R4', 0.7),
    text([27, 28.4], 'R5', 0.7),
    text([40.6, 22.6], 'R6', 0.7),
    text([42.3, 13.5], 'SWD', 0.9),
    text([45.4, 28.2], 'UART', 0.9),
    ...['3V3', 'DIO', 'CLK', 'RST', 'GND'].map((l, k) => text([48.3, j2(k)[1]], l, 0.72)),
    ...['TX', 'RX', 'GND'].map((l, k) => text([48.3, j3(k)[1]], l, 0.72)),
    text([27, 33.2], 'SENS-01  REV A', 1.2),
    { kind: 'circle', at: [20.9, 11.9], r: 0.3, fill: true },
    { kind: 'rect', at: Y1, size: [6.4, 3.9], width: 0.12 },
  ];
  return {
    width: W,
    height: H,
    thickness: T,
    corner: 1.5,
    copper: 'both',
    mask: 'verde',
    finish: 'enig',
    pads,
    traces,
    vias: (
      [
        [11, 22],
        [6, 31.5],
        [23, 14],
        [28, 14],
        [23, 19],
        [28, 19],
        [25.5, 16.5],
        [30, 31],
        [42.5, 18],
        [13, 7],
        [26, 3.5],
        [5, 9],
      ] as Point[]
    ).map((at) => ({ at, net: 'GND' })),
    holes: [
      ...(
        [
          [2.8, 2.8],
          [47.2, 32.2],
          [2.8, 32.2],
        ] as Point[]
      ).map((at) => ({ at, drill: 2.2 })),
      // Milled slot around the sensor: three routed holes per side.
      ...[40.9, 42].map((x) => ({ at: [x, 4.4] as Point, drill: 1 })),
    ],
    pours: [
      {
        outline: [
          [0.5, 0.5],
          [W - 0.5, 0.5],
          [W - 0.5, H - 0.5],
          [0.5, H - 0.5],
        ],
        side: 'bottom',
        net: 'GND',
        clearance: 0.3,
      },
    ],
    silk,
  };
}

const LAYOUT = layout();
const BLOCKS = ['all'];

function place(point: Point, deg = 0, up = 0) {
  const [x, y, z] = boardPoint(LAYOUT, point);
  return { position: [x, y + up, z] as Vec3, rotation: [0, (deg * Math.PI) / 180, 0] as Vec3 };
}
const spot = (point: Point, up = 0): Vec3 => place(point, 0, up).position;

/** Where the red tip rests for each test point (on a pad or a solder joint). */
const POINTS: Record<Exclude<SensorPoint, 'nenhum'>, [Point, number]> = {
  vbus: [TP.vbus!, 0.05],
  '3v3': [TP['3v3']!, 0.05],
  vdda: [TP.vdda!, 0.05],
  boot0: [[chip('R2')[0], chip('R2')[1] - 0.9], 0.45],
  osc: [[Y1[0] + 2.7, Y1[1]], 0.1],
  sda: [[chip('R4')[0], chip('R4')[1] + 0.9], 0.45],
  scl: [[chip('R3')[0], chip('R3')[1] + 0.9], 0.45],
  led: [[D1[0] - 1.1, D1[1]], 0.4],
};

/** Blocks of the schematic on the board: centre, width, depth (mm). */
const RINGS: Record<SensorBlock, [Point, number, number][]> = {
  nenhum: [],
  alimentacao: [[[10, 13.6], 20, 15]],
  reset: [
    [SW1, 9, 9],
    [[15.5, 20.6], 4.6, 3.6],
  ],
  clock: [[[18, 27], 8.4, 8]],
  boot: [[chip('R2'), 2.6, 3.8]],
  depuracao: [
    [J2, 5, 14.4],
    [J3, 5, 9.4],
  ],
  perifericos: [
    [[35.8, 7], 10.6, 9.6],
    [[28.6, 27], 8.4, 3.6],
    [[38.5, 27], 9.4, 11.6],
  ],
};

const BLOCK_LABELS: Record<SensorBlock, string> = {
  nenhum: 'Placa inteira',
  alimentacao: 'Alimentação',
  reset: 'Reset',
  clock: 'Clock',
  boot: 'Boot',
  depuracao: 'Depuração',
  perifericos: 'Periféricos',
};
const POINT_LABELS: Record<SensorPoint, string> = {
  nenhum: 'Sem pontas',
  vbus: 'VBUS (5 V)',
  '3v3': '3V3',
  vdda: 'VDDA',
  boot0: 'BOOT0',
  osc: 'OSC_OUT',
  sda: 'SDA',
  scl: 'SCL',
  led: 'LED D1',
};
const CABLE_LABELS: Record<SensorCable, string> = {
  nenhum: 'Nenhum',
  fonte: 'Fonte de bancada',
  swd: 'Sonda SWD no J2',
  serial: 'Conversor USB-serial no J3',
};
const FAULT_LABELS: Record<SensorFault, string> = {
  nenhum: 'Nenhum',
  ponte: 'Ponte de solda no regulador',
  queimada: 'Regulador queimado',
  'sem-pullups': 'R3 e R4 não montados',
  'led-invertido': 'LED montado invertido',
};

const pick = <K extends string>(labels: Record<K, string>, v: unknown): K =>
  (String(v) in labels ? String(v) : 'nenhum') as K;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const led = Number(p.led);
  return {
    block: pick(BLOCK_LABELS, p.block),
    probe: pick(POINT_LABELS, p.probe),
    cable: pick(CABLE_LABELS, p.cable),
    fault: pick(FAULT_LABELS, p.fault),
    led: Number.isFinite(led) ? Math.min(Math.max(led, 0), 1) : 0,
  };
};
const options = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));

export const meta: PartMeta = {
  id: 'sensor-board',
  label: 'Placa do sensor (Cortex-M4)',
  category: 'placas',
  summary:
    'Placa de 50 × 35 mm com microcontrolador de 48 terminais, USB-C, regulador, cristal, sensor de temperatura e umidade, conectores de depuração e serial, botões e LED.',
  defaults: { block: 'nenhum', probe: 'nenhum', cable: 'nenhum', fault: 'nenhum', led: 1 },
  controls: {
    block: { kind: 'select', label: 'Destacar', options: options(BLOCK_LABELS) },
    probe: { kind: 'select', label: 'Pontas de prova', options: options(POINT_LABELS) },
    cable: { kind: 'select', label: 'Cabo', options: options(CABLE_LABELS) },
    fault: { kind: 'select', label: 'Defeito', options: options(FAULT_LABELS) },
    led: { kind: 'number', label: 'Brilho do LED', min: 0, max: 1, step: 0.05 },
  },
  annotations: () =>
    (
      [
        ['sb-u1', 'U1: microcontrolador Cortex-M4 de 48 terminais'],
        ['sb-u2', 'U2: regulador de 3,3 V'],
        ['sb-j1', 'J1: USB-C, entrada de 5 V'],
        ['sb-y1', 'Y1: cristal de 8 MHz, com C9 e C10'],
        ['sb-u3', 'U3: sensor de temperatura e umidade, no I2C'],
        ['sb-j2', 'J2: depuração SWD'],
        ['sb-j3', 'J3: serial de log'],
        ['sb-d1', 'D1: LED no PA5'],
      ] as const
    ).map(([anchor, text]) => ({ at: [0, 0, 0] as Vec3, anchor, text })),
  explode: true,
  animated: (props) => resolve(props).fault === 'queimada',
  describe: (props) => {
    const p = resolve(props);
    return [
      'Placa verde de 50 × 35 mm. Conector USB-C na borda esquerda, com o regulador ao lado; microcontrolador quadrado no centro; cristal metálico e botão de reset embaixo, à esquerda; sensor no alto, à direita; duas barras de pinos na borda direita; LED e botão do usuário embaixo.',
      p.block !== 'nenhum' ? `Em destaque: ${BLOCK_LABELS[p.block].toLowerCase()}.` : '',
      p.probe !== 'nenhum'
        ? `A ponta de prova vermelha está em ${POINT_LABELS[p.probe]} e a preta no GND.`
        : '',
      p.cable !== 'nenhum' ? `Ligado: ${CABLE_LABELS[p.cable].toLowerCase()}.` : '',
      p.fault !== 'nenhum' ? `Defeito visível: ${FAULT_LABELS[p.fault].toLowerCase()}.` : '',
      p.led > 0 ? 'LED verde aceso.' : 'LED apagado.',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.16, 1.25, 0.85],
  stage: { surface: 'tapete', margin: 0.95 },
};

export default function SensorBoard(props: SensorBoardProps) {
  const p = resolve(props as PartProps);
  const s = spot;
  const items: ChipItem[] = CHIPS.filter(
    (c) => !(p.fault === 'sem-pullups' && (c.ref === 'R3' || c.ref === 'R4')),
  ).map((c) => {
    const [x, , z] = s(c.at);
    return { at: [x, z], rot: c.deg ?? 0, size: c.size ?? '0603', kind: c.kind };
  });
  const lit = p.fault === 'led-invertido' || p.fault === 'queimada' ? 0 : p.led;
  const red = p.probe === 'nenhum' ? null : POINTS[p.probe];
  return (
    <group position={[0, BASE, 0]}>
      <BatchRoot blocks={BLOCKS}>
        <PrintedCircuitBoard layout={LAYOUT} />
        <BakeLayer
          lift={[0, 22, -10]}
          extras={
            <>
              <Anchor name="sb-u1" position={s(U1, 1.6)} />
              <Anchor name="sb-u2" position={s(U2, 1.2)} />
              <Anchor name="sb-y1" position={s(Y1, 1.3)} />
              <Anchor name="sb-u3" position={s(U3, 1)} />
              <Anchor name="sb-d1" position={s(D1, 1)} />
              <GlowSprite
                always
                color={LED_COLORS.verde.light}
                intensity={lit * 0.8}
                size={5}
                position={s(D1, SMD_LED_TOP + 0.3)}
              />
            </>
          }
        >
          <BakeBlock id="all">
            <BakePart {...place(U1)}>
              <IcQfp package="qfp" pins={48} code="CM4F-256K" dateCode="2638" />
            </BakePart>
            <BakePart {...place(U2, 90)}>
              <Sot23 lines={['33']} />
            </BakePart>
            <BakePart {...place(Y1)}>
              <CanCrystal />
            </BakePart>
            <BakePart {...place(U3)}>
              <ClimateSensor />
            </BakePart>
            <BakePart {...place(D1, p.fault === 'led-invertido' ? 180 : 0)}>
              <SmdLed
                light={LED_COLORS.verde.light}
                lens={lit > 0 ? LED_COLORS.verde.lens : '#2c4a38'}
                brightness={lit}
              />
            </BakePart>
            <BakePart position={[0, T, 0]}>
              <ChipParts items={items} />
            </BakePart>
          </BakeBlock>
        </BakeLayer>
        <BakeLayer
          lift={[0, 34, -16]}
          delay={0.08}
          extras={
            <>
              <Anchor name="sb-j1" position={s(J1, 3.4)} />
              <Anchor name="sb-j2" position={s(J2, 9)} />
              <Anchor name="sb-j3" position={s(J3, 9)} />
            </>
          }
        >
          <BakeBlock id="all">
            <BakePart {...place(J1, -90)}>
              <UsbCReceptacle />
            </BakePart>
            <BakePart {...place(SW1, 0, -3.5)}>
              <TactileButton size={6} capColor="preto" />
            </BakePart>
            <BakePart {...place(SW2, 0, -3.5)}>
              <TactileButton size={6} capColor="azul" />
            </BakePart>
            <BakePart {...place(J2, 90, -3)}>
              <PinHeader rows={1} pins={5} jumperAt={-1} plated="ouro" />
            </BakePart>
            <BakePart {...place(J3, 90, -3)}>
              <PinHeader rows={1} pins={3} jumperAt={-1} plated="ouro" />
            </BakePart>
          </BakeBlock>
        </BakeLayer>
      </BatchRoot>

      <FocusRings
        line={0.4}
        rings={RINGS[p.block].map(([at, w, d]) => ({ at: s(at, 0.06), w, d }))}
      />
      {red && <BoardProbes red={s(red[0], red[1])} black={s(TP.gnd!, 0.05)} />}
      {p.cable === 'swd' && (
        <HeaderCable
          pins={[0, 1, 2, 3, 4].map((k) => s(j2(k), 2.6))}
          colors={['#c8302a', '#2f7ed8', '#e6b422', '#e8e6df', '#1d1d1f']}
          to={[90, 2, -18]}
        />
      )}
      {p.cable === 'serial' && (
        <HeaderCable
          pins={[0, 1, 2].map((k) => s(j3(k), 2.6))}
          colors={['#3aa655', '#e8e6df', '#1d1d1f']}
          to={[90, 2, 24]}
        />
      )}
      {p.cable === 'fonte' && <SupplyWires />}
      {p.fault === 'ponte' && <SolderBridge />}
      {p.fault === 'queimada' && (
        <>
          {[3.4, 2.9, 2.5, 2.1, 1.7].map((r, i) => (
            <mesh
              key={r}
              position={s([U2[0] + 0.5 - i * 0.12, U2[1] + i * 0.1], 0.05 + i * 0.004)}
              rotation={[-Math.PI / 2, 0, i * 0.7]}
              scale={[1.25, 1, 1]}
            >
              <circleGeometry args={[r, 40]} />
              <Material color="#120c07" roughness={0.95} opacity={0.34} transparent />
            </mesh>
          ))}
          <mesh position={s(U2, 0.62)}>
            <boxGeometry args={[1.5, 1.05, 3.1]} />
            <Material color="#0c0a09" roughness={1} />
          </mesh>
          <Smoke position={s(U2, 1.3)} intensity={0.8} radius={1} height={26} />
        </>
      )}
    </group>
  );
}

/** Solder joining the output of the regulator to the ground pad next to it. */
function SolderBridge() {
  const [x, y, z] = spot([U2[0] - 1.05, U2[1]]);
  return (
    <mesh position={[x, y + 0.1, z]} scale={[0.5, 0.42, 1.25]}>
      <sphereGeometry args={[1, 32, 20]} />
      <Material preset="tin" color="#d5d8da" roughness={0.16} />
    </mesh>
  );
}

/** Wires of the bench supply soldered to the 5 V and ground test pads. */
function SupplyWires() {
  const wire = (at: Point, color: string, side: number) => {
    const [x, y, z] = spot(at, 0.3);
    return (
      <group>
        <mesh position={[x, y, z]} scale={[1, 0.6, 1]}>
          <sphereGeometry args={[0.85, 24, 16]} />
          <Material preset="tin" roughness={0.18} />
        </mesh>
        <group userData={{ noFrame: true }}>
          <Wire
            points={[
              [x, y + 0.2, z],
              [x - 2, y + 2.5, z + side],
              [x - 14, y + 5, z + side * 5],
              [x - 60, 2, z + side * 12],
            ]}
            radius={0.9}
            smooth
            material={{ preset: 'siliconeRubber', color }}
          />
        </group>
      </group>
    );
  };
  return (
    <group>
      {wire(TP.vbus!, '#c8302a', -1)}
      {wire([6, 31.5], '#1d1d1f', 1)}
    </group>
  );
}

/** 8 MHz crystal in a 5 × 3,2 mm can: ceramic base, metal lid with a welded rim. */
function CanCrystal() {
  return (
    <group>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[5, 0.5, 3.2]} />
        <Material preset="ceramicTan" color="#3a3836" />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[4.7, 0.16, 2.9]} />
        <Material preset="nickel" color="#c9b98c" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[4.2, 0.3, 2.4]} />
        <Material preset="nickel" roughness={0.22} />
      </mesh>
      {[-0.55, 0, 0.55].map((z, i) => (
        <mesh key={z} position={[0, 0.955, z * 0.9]}>
          <boxGeometry args={[i === 1 ? 2 : 2.6, 0.006, 0.16]} />
          <Material color="#4a4a4c" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/** Humidity and temperature sensor: black DFN with the round window of the membrane. */
function ClimateSensor() {
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.5, 0.9, 2.5]} />
        <Material preset="epoxyBlack" color="#1b1c1f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.91, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.62, 0.78, 40]} />
        <Material color="#3c3d42" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.905, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.63, 40]} />
        <Material color="#8f9092" roughness={0.95} />
      </mesh>
      <mesh position={[-0.95, 0.905, 0.95]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.13, 20]} />
        <Material color="#cfcfd2" roughness={0.8} />
      </mesh>
    </group>
  );
}
