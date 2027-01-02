/**
 * The study board of the embedded systems track (M37 to M46): a generic
 * 32-bit Cortex-M development board, 90 × 56 mm, dark blue mask, ENIG (gold)
 * finish, no names or logos of any manufacturer. On the left, past the milled
 * slots, the debug probe (USB-C, its own microcontroller, the SWD link); on
 * the right the target: microcontroller in LQFP-64 (10 × 10 mm, 0,5 mm pitch,
 * JEDEC MS-026), 8 MHz HC-49/S crystal, 32,768 kHz crystal (3,2 × 1,5 mm),
 * SOT-223 3,3 V regulator, one decoupling capacitor per supply pin, RESET and
 * USER buttons, power, serial and PA5 LEDs, and two rows of 20 female headers
 * at 2,54 mm.
 *
 * `focus` circles one functional block with a lit outline, so a lesson
 * can point at the power tree, the clock, the debug port or the pins.
 */
import { Anchor } from '../core/view';
import { GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import { mergeAll } from './_semi-geometry';
import { Path, PlaneGeometry, Shape, ShapeGeometry } from 'three';
import {
  boardPoint,
  type PcbLayout,
  type PcbPad,
  type PcbSilk,
  type PcbTrace,
  type PcbVia,
  type Point,
} from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { BakeBlock, BakeLayer, BakePart, BatchRoot } from './_gate-batch';
import {
  ChipParts,
  CrystalHc49,
  FemaleHeader,
  pinRow,
  SmdElectrolytic,
  SmdLed,
  SMD_LED_TOP,
  Sot223,
  Sot23,
  type ChipItem,
  type ChipKind,
} from './_mcu-parts';
import IcQfp from './ic-qfp';
import { LED_COLORS } from './led';
import PinHeader from './pin-header';
import TactileButton from './tactile-button';
import UsbCReceptacle from './usb-c-receptacle';

export type CortexBlock =
  'nenhum' | 'mcu' | 'alimentacao' | 'clock' | 'reset' | 'depuracao' | 'pinos' | 'leds';

export interface CortexBoardProps {
  power?: boolean;
  /** Brightness of the green LED on PA5, 0 to 1. */
  led?: number;
  /** Serial traffic: the amber LED of the probe is lit. */
  serial?: boolean;
  /** USER button held down. */
  button?: boolean;
  /** Functional block kept in colour. */
  focus?: CortexBlock;
}

const W = 90;
const H = 56;
const T = 1.6;
/** Board height above the bench: it rests on the tails of its headers. */
export const CORTEX_BASE = 2.4;
export const CORTEX_TOP = CORTEX_BASE + T;
const SLOT_X = 25;

const U1: Point = [57, 27];
const U2: Point = [13.5, 31];
const Y1: Point = [41.5, 32.5];
const Y2: Point = [44.5, 22];
const Y3: Point = [13.5, 42];
const REG: Point = [33, 14];
const C_IN: Point = [30, 24];
const C_OUT: Point = [30, 33];
const Q1: Point = [20.5, 17];
const USB: Point = [3.2, 17];
const SWD: Point = [22, 46.5];
const B_RESET: Point = [33, 43];
const B_USER: Point = [80, 27];
const LED_PWR: Point = [39.5, 13];
const LED_COM: Point = [10, 24];
const LED_USER: Point = [72.5, 20];

const ROWS = 20;
const ROW_X = 59;
const ROW_TOP = 4;
const ROW_BOTTOM = 52;
const TOP_LABELS =
  'GND 5V 3V3 RST PC13 PC14 PC15 PA0 PA1 PA2 PA3 PA4 PA5 PA6 PA7 PC4 PC5 PB0 PB1 GND'.split(' ');
const BOTTOM_LABELS =
  'GND VBAT BOOT PB9 PB8 PB7 PB6 PB5 PB4 PB3 PD2 PC12 PC11 PC10 PA15 PA12 PA11 PA10 PA9 3V3'.split(
    ' ',
  );
const pinX = (i: number) => ROW_X + (i - (ROWS - 1) / 2) * 2.54;

/** Position of a header socket by its name ("PA5"), in the part's space (top of the header). */
export function cortexPin(label: string): Vec3 {
  const top = TOP_LABELS.indexOf(label);
  const i = top >= 0 ? top : BOTTOM_LABELS.indexOf(label);
  const [x, , z] = boardPoint({ width: W, height: H, thickness: T }, [
    pinX(Math.max(i, 0)),
    top >= 0 ? ROW_TOP : ROW_BOTTOM,
  ]);
  return [x, CORTEX_TOP + 8.5, z];
}

interface Chip {
  at: Point;
  deg?: number;
  kind: ChipKind;
  block: CortexBlock;
  size?: '0402' | '0603' | '0805';
}

const CHIPS: Chip[] = [
  // Decoupling: one capacitor per supply pin, as close as it gets.
  { at: [48.9, 24], deg: 90, kind: 'c', block: 'alimentacao' },
  { at: [48.9, 30], deg: 90, kind: 'c', block: 'alimentacao' },
  { at: [65.3, 24], deg: 90, kind: 'c', block: 'alimentacao' },
  { at: [65.3, 30], deg: 90, kind: 'c', block: 'alimentacao' },
  { at: [54, 18.7], kind: 'c', block: 'alimentacao' },
  { at: [60, 35.3], kind: 'c', block: 'alimentacao' },
  { at: [37.5, 20.5], deg: 90, kind: 'c', size: '0805', block: 'alimentacao' },
  { at: [39.5, 16.5], kind: 'r', block: 'alimentacao' },
  // Crystal load capacitors.
  { at: [37.6, 37.8], deg: 90, kind: 'c', block: 'clock' },
  { at: [45.4, 37.8], deg: 90, kind: 'c', block: 'clock' },
  { at: [42.3, 18.6], deg: 90, kind: 'c', block: 'clock' },
  { at: [46.7, 18.6], deg: 90, kind: 'c', block: 'clock' },
  // Reset RC, boot pull-down, LED and button resistors.
  { at: [39, 42], deg: 90, kind: 'r', block: 'reset' },
  { at: [41, 42], deg: 90, kind: 'c', block: 'reset' },
  { at: [44, 43.5], kind: 'r', block: 'reset' },
  { at: [72.5, 16.5], kind: 'r', block: 'leds' },
  { at: [85.8, 27], deg: 90, kind: 'r', block: 'pinos' },
  // Probe.
  { at: [7.4, 31], deg: 90, kind: 'c', block: 'depuracao' },
  { at: [19.6, 31], deg: 90, kind: 'c', block: 'depuracao' },
  { at: [10, 21.2], kind: 'r', block: 'depuracao' },
  { at: [13.5, 24.5], kind: 'r', block: 'depuracao' },
  { at: [13.5, 21.8], kind: 'r', block: 'depuracao' },
  { at: [10.2, 46], deg: 90, kind: 'c', block: 'depuracao' },
  { at: [16.8, 46], deg: 90, kind: 'c', block: 'depuracao' },
];

const local = (at: Point, deg: number, [lx, lz]: readonly [number, number]): Point => {
  const a = (deg * Math.PI) / 180;
  return [at[0] + lx * Math.cos(a) + lz * Math.sin(a), at[1] - lx * Math.sin(a) + lz * Math.cos(a)];
};
const smd = (at: Point, deg: number, list: [number, number, number, number][]): PcbPad[] =>
  list.map(([x, z, w, h]) => ({
    at: local(at, deg, [x, z]),
    size: [w, h] as Point,
    rotation: deg,
    shape: 'rect' as const,
  }));
const qfpPads = (pins: number, pitch: number, out: number): [number, number, number, number][] =>
  [0, 1, 2, 3].flatMap((side) =>
    pinRow(pins / 4, pitch).map((t): [number, number, number, number] => {
      const a = pitch * 0.55;
      if (side === 0) return [t, out, a, 1.5];
      if (side === 1) return [out, -t, 1.5, a];
      if (side === 2) return [-t, -out, a, 1.5];
      return [-out, t, 1.5, a];
    }),
  );

const U1_PADS = smd(U1, 0, qfpPads(64, 0.5, 5.75));
const text = (
  at: Point,
  value: string,
  size = 1,
  extra: Partial<Extract<PcbSilk, { kind: 'text' }>> = {},
): PcbSilk => ({ kind: 'text', at, text: value, size, ...extra });

function layout(): PcbLayout {
  const pads: PcbPad[] = [];
  const silk: PcbSilk[] = [];
  const traces: PcbTrace[] = [];
  for (const [y, labels, top] of [
    [ROW_TOP, TOP_LABELS, true],
    [ROW_BOTTOM, BOTTOM_LABELS, false],
  ] as const)
    labels.forEach((label, i) => {
      const x = pinX(i);
      pads.push({
        at: [x, y],
        drill: 1,
        size: 1.7,
        solder: true,
        ...(label === 'GND' ? { net: 'GND' } : {}),
        ...(i === 0 ? { shape: 'square' as const } : {}),
      });
      silk.push(
        text([x, y + (top ? 1.95 : -1.95)], label, 0.95, {
          rotation: 90,
          align: top ? 'right' : 'left',
          font: 'mono',
        }),
      );
    });

  pads.push(...U1_PADS, ...smd(U2, 0, qfpPads(32, 0.8, 4.25)));
  const sot223: [number, number, number, number][] = [
    ...pinRow(3, 2.3).map((x): [number, number, number, number] => [x, -2.95, 1, 1.8]),
    [0, 2.95, 3.3, 1.8],
  ];
  pads.push(...smd(REG, 0, sot223));
  pads.push(
    ...smd(Q1, 0, [
      [-0.95, -1.05, 0.8, 0.9],
      [0.95, -1.05, 0.8, 0.9],
      [0, 1.05, 0.8, 0.9],
    ]),
  );
  for (const at of [C_IN, C_OUT])
    pads.push(
      ...smd(at, 90, [
        [-2.65, 0, 2.6, 1.6],
        [2.65, 0, 2.6, 1.6],
      ]),
    );
  pads.push(
    ...smd(Y2, 0, [
      [-1.25, 0, 1, 1.8],
      [1.25, 0, 1, 1.8],
    ]),
  );
  for (const at of [Y1, Y3])
    for (const s of [-1, 1]) pads.push({ at: local(at, 0, [s * 2.44, 0]), drill: 0.8, size: 1.6 });
  for (const at of [LED_PWR, LED_COM, LED_USER])
    pads.push(
      ...smd(at, 0, [
        [-0.9, 0, 0.9, 1.3],
        [0.9, 0, 0.9, 1.3],
      ]),
    );
  for (const at of [B_RESET, B_USER])
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        pads.push({ at: local(at, 0, [sx * 3.25, sz * 2.25]), drill: 1, size: 1.8 });
  for (const p of pinRow(5)) pads.push({ at: local(SWD, 90, [p, 0]), drill: 0.9, size: 1.6 });
  // USB-C: signal row behind the shell and the four shell tabs.
  pads.push(
    ...smd(
      [USB[0] + 4.1, USB[1]],
      0,
      pinRow(12, 0.5).map((z): [number, number, number, number] => [0, z, 1.1, 0.3]),
    ),
  );
  for (const sx of [-2, 2])
    for (const sz of [-4.4, 4.4])
      pads.push({ at: [USB[0] + sx, USB[1] + sz], drill: 0.7, size: [1.8, 1.1], shape: 'oval' });
  for (const c of CHIPS) {
    const [x, w, h] = c.size === '0805' ? [0.95, 1, 1.4] : [0.8, 0.9, 0.95];
    pads.push(
      ...smd(c.at, c.deg ?? 0, [
        [-x, 0, w, h],
        [x, 0, w, h],
      ]),
    );
  }

  // Fan-out: 16 pins of each horizontal side of the microcontroller to the headers.
  for (const [side, row, dir] of [
    [-1, ROW_TOP, -1],
    [1, ROW_BOTTOM, 1],
  ] as const)
    for (let k = 0; k < 16; k++) {
      const px = U1[0] + (k - 7.5) * 0.5;
      const tx = pinX(k + 2);
      const near = U1[1] + side * 6.4;
      const spread = Math.abs(k - 7.5);
      const turn = near + dir * (1.2 + (8 - spread) * 0.42);
      const end = row - dir * 4.6;
      const reach = Math.min(Math.abs(tx - px), Math.abs(end - turn));
      const mid = px + Math.sign(tx - px) * reach;
      traces.push({
        points: [
          [px, near],
          [px, turn],
          [mid, turn + dir * reach],
          ...(Math.abs(mid - tx) > 0.1 ? ([[tx, turn + dir * reach]] as Point[]) : []),
          [tx, row],
        ],
        width: 0.2,
      });
    }
  // Crystal, supply, USB pair, LED and button lines.
  const t = (width: number, ...points: Point[]) => traces.push({ points, width });
  t(0.25, [43.94, 32.5], [46, 30.4], [51, 30.4]);
  t(0.25, [39.06, 32.5], [39.06, 29.4], [51, 28.9]);
  t(0.25, [45.75, 22], [47.5, 23.9], [51, 24.4]);
  t(0.9, [20.5, 18], [20.5, 20.5], [27, 20.5], [30, 21.3]);
  t(0.9, [30, 21.3], [30.7, 17], [30.7, 11.05]);
  t(0.9, [33, 16.95], [33, 19], [35.5, 27], [30, 30.3]);
  t(0.25, [7.9, 16.75], [9, 16.75], [12.7, 20.4], [12.7, 21.8]);
  t(0.25, [7.9, 17.25], [8.6, 17.25], [11.6, 20.3], [11.6, 23.6], [12.7, 24.5]);
  t(0.3, [73.4, 20], [76, 20], [76.75, 24.75]);
  t(0.3, [63.5, 26.25], [70, 26.25], [71.6, 24.6], [71.6, 20]);
  // SWD link crossing between the slots, from the probe to the target.
  for (let k = 0; k < 3; k++)
    t(0.25, [17.75, 30.2 + k * 0.8], [22, 38 + k * 0.8], [30, 38 + k * 0.8], [47, 33.2 + k * 0.5]);

  const vias: PcbVia[] = (
    [
      [48, 14],
      [68, 14],
      [48, 42],
      [68, 42],
      [70, 32],
      [70, 36],
      [86, 20],
      [86, 38],
      [28, 48],
      [37, 47.5],
      [5, 8],
      [20, 8],
      [5, 50],
      [14, 51],
      [53, 27],
      [55, 25],
      [59, 29],
      [61, 27],
    ] as Point[]
  ).map((at) => ({ at, net: 'GND' }));

  silk.push(
    text([74, 38.2], 'CORTEX-M4', 2.1),
    text([74, 41], '168 MHz · 3,3 V', 1.15, { font: 'mono' }),
    text([13.5, 6.4], 'SONDA SWD', 1.5),
    text([13.5, 8.9], 'USB-C · 5 V', 1, { font: 'mono' }),
    text([33, 38.4], 'RESET', 1.1),
    text([80, 32.2], 'USER · PC13', 0.95),
    text([72.5, 22.4], 'LD2 PA5', 0.95),
    text([39.5, 10.9], '3V3', 0.95),
    text([5.6, 24], 'COM', 0.9),
    text([33, 9.6], 'U3 LDO', 0.9),
    text([50.2, 20.2], 'U1', 1),
    text([41.5, 36.1], 'Y1 8 MHz', 0.9),
    text([41.5, 24.1], 'Y2', 0.8),
    text([17.8, 46.5], 'SWD', 1, { rotation: 90 }),
    { kind: 'circle', at: [50.5, 21.6], r: 0.4, fill: true },
    { kind: 'rect', at: [41.5, 32.5], size: [12, 5.4], width: 0.14 },
    { kind: 'rect', at: B_RESET, size: [6.9, 6.9], width: 0.14 },
    { kind: 'rect', at: B_USER, size: [6.9, 6.9], width: 0.14 },
  );
  // Milled slots between the probe and the target: rows of routed holes.
  const holes = [
    { at: [4, 4] as Point, drill: 3.2 },
    { at: [4, 52] as Point, drill: 3.2 },
    { at: [86.5, 10] as Point, drill: 3.2 },
    { at: [86.5, 46] as Point, drill: 3.2 },
    ...[
      3, 5.1, 7.2, 9.3, 11.4, 13.5, 24, 26.1, 28.2, 30.3, 32.4, 42, 44.1, 46.2, 48.3, 50.4, 52.5,
    ].map((y) => ({ at: [SLOT_X, y] as Point, drill: 1.5 })),
  ];
  return {
    width: W,
    height: H,
    thickness: T,
    corner: 2.2,
    copper: 'both',
    mask: '#0d2a52',
    finish: 'enig',
    pads,
    traces,
    vias,
    holes,
    pours: [
      {
        outline: [
          [0.6, 0.6],
          [W - 0.6, 0.6],
          [W - 0.6, H - 0.6],
          [0.6, H - 0.6],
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
const BLOCKS: CortexBlock[] = [
  'mcu',
  'alimentacao',
  'clock',
  'reset',
  'depuracao',
  'pinos',
  'leds',
];
const LIFT_LOW: Vec3 = [0, 34, -16];
const LIFT_MID: Vec3 = [0, 50, -24];
const LIFT_TALL: Vec3 = [0, 64, -31];

function place(point: Point, deg = 0, up = 0) {
  const [x, y, z] = boardPoint(LAYOUT, point);
  return { position: [x, y + up, z] as Vec3, rotation: [0, (deg * Math.PI) / 180, 0] as Vec3 };
}
const spot = (point: Point, up = 0): Vec3 => place(point, 0, up).position;

const chipItems = (block: CortexBlock): ChipItem[] =>
  CHIPS.filter((c) => c.block === block).map((c) => {
    const [x, , z] = spot(c.at);
    return { at: [x, z], rot: c.deg ?? 0, size: c.size ?? '0603', kind: c.kind };
  });

const clamp01 = (v: number) => Math.min(Math.max(Number.isFinite(v) ? v : 0, 0), 1);
const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    power: p.power !== false,
    led: p.power === false ? 0 : clamp01(Number(p.led)),
    serial: p.power !== false && p.serial === true,
    button: p.button === true,
    focus: (BLOCKS as string[]).includes(String(p.focus)) ? (p.focus as CortexBlock) : 'nenhum',
  };
};

const NOTES: Record<Exclude<CortexBlock, 'nenhum'>, [string, string][]> = {
  mcu: [['cx-u1', 'Microcontrolador Cortex-M4: 64 terminais com passo de 0,5 mm']],
  alimentacao: [
    ['cx-reg', 'Regulador: baixa os 5 V do USB para 3,3 V'],
    ['cx-cap', 'Capacitor de desacoplamento: um por pino de alimentação, colado no chip'],
  ],
  clock: [
    ['cx-y1', 'Cristal de 8 MHz: a referência da árvore de clock'],
    ['cx-y2', 'Cristal de 32,768 kHz: o relógio de tempo real'],
  ],
  reset: [['cx-reset', 'Botão RESET: recomeça pelo vetor de reset']],
  depuracao: [
    ['cx-usb', 'USB-C: alimenta, grava, depura e leva a serial'],
    ['cx-probe', 'Sonda SWD embutida: um segundo microcontrolador que grava e depura o primeiro'],
  ],
  pinos: [
    ['cx-pins', 'Conector dos pinos, com o nome de cada um na serigrafia'],
    ['cx-user', 'Botão USER, ligado ao PC13'],
  ],
  leds: [['cx-led', 'LED verde LD2, ligado ao PA5']],
};

const FOCUS_LABELS: Record<CortexBlock, string> = {
  nenhum: 'Placa inteira',
  mcu: 'Microcontrolador',
  alimentacao: 'Alimentação',
  clock: 'Clock',
  reset: 'Reset e boot',
  depuracao: 'Sonda de depuração',
  pinos: 'Pinos e botão',
  leds: 'LED do usuário',
};

export const meta: PartMeta = {
  id: 'cortex-board',
  label: 'Placa de estudo Cortex-M',
  category: 'placas',
  summary:
    'Placa de estudo com microcontrolador Cortex-M4 de 64 terminais, sonda de depuração embutida, cristais, regulador, botões, LED no PA5 e duas barras de pinos.',
  defaults: { power: true, led: 1, serial: false, button: false, focus: 'nenhum' },
  controls: {
    focus: {
      kind: 'select',
      label: 'Destacar',
      options: (Object.keys(FOCUS_LABELS) as CortexBlock[]).map((value) => ({
        value,
        label: FOCUS_LABELS[value],
      })),
    },
    power: { kind: 'toggle', label: 'Placa alimentada' },
    led: { kind: 'number', label: 'Brilho do LED no PA5', min: 0, max: 1, step: 0.05 },
    serial: { kind: 'toggle', label: 'Serial em uso' },
    button: { kind: 'toggle', label: 'Botão USER apertado' },
  },
  annotations: (props) => {
    const { focus } = resolve(props);
    const list = focus === 'nenhum' ? Object.values(NOTES).flat() : NOTES[focus];
    const notes: PartAnnotation[] = list.map(([anchor, text]) => ({ at: [0, 0, 0], anchor, text }));
    if (focus === 'nenhum')
      notes.push(
        {
          at: [0, 0, 0],
          anchor: 'pcb-copper',
          text: 'Cobre: trilhas e plano de terra',
          exploded: true,
        },
        {
          at: [0, 0, 0],
          anchor: 'pcb-silk',
          text: 'Serigrafia: o nome de cada pino',
          exploded: true,
        },
      );
    return notes;
  },
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return [
      'Placa azul de 90 × 56 mm. À esquerda, separada por um picote, a sonda de depuração com o conector USB-C. No centro da outra parte, o microcontrolador quadrado de 64 terminais, cercado de capacitores, com os dois cristais ao lado; em cima e embaixo, as barras de 20 pinos com o nome de cada um.',
      p.power
        ? p.led > 0
          ? 'Placa alimentada, com o LED verde do PA5 aceso.'
          : 'Placa alimentada, com o LED do PA5 apagado.'
        : 'Placa desligada.',
      p.focus !== 'nenhum' ? `Em destaque: ${FOCUS_LABELS[p.focus].toLowerCase()}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.28, 1.15, 0.95],
  stage: { surface: 'tapete', margin: 1.06 },
};

export default function CortexBoard(props: CortexBoardProps) {
  const p = resolve(props as PartProps);
  const s = spot;
  const leds = [
    { at: LED_PWR, block: 'alimentacao', color: LED_COLORS.vermelho, level: p.power ? 0.7 : 0 },
    { at: LED_COM, block: 'depuracao', color: LED_COLORS.amarelo, level: p.serial ? 1 : 0 },
    { at: LED_USER, block: 'leds', color: LED_COLORS.verde, level: p.led },
  ] as const;
  return (
    <group position={[0, CORTEX_BASE, 0]}>
      <BatchRoot blocks={BLOCKS}>
        <PrintedCircuitBoard layout={LAYOUT} />
        <BakeLayer
          lift={LIFT_LOW}
          extras={
            <>
              <Anchor name="cx-u1" position={s(U1, 1.6)} />
              <Anchor name="cx-reg" position={s(REG, 1.9)} />
              <Anchor name="cx-cap" position={s([65.3, 24], 0.8)} />
              <Anchor name="cx-y2" position={s(Y2, 1)} />
              <Anchor name="cx-probe" position={s(U2, 1.2)} />
              <Anchor name="cx-led" position={s(LED_USER, 1)} />
              {leds.map((l) => (
                <GlowSprite
                  key={l.block}
                  color={l.color.light}
                  intensity={l.level * 0.8}
                  size={6}
                  position={s(l.at, SMD_LED_TOP + 0.3)}
                />
              ))}
            </>
          }
        >
          <BakeBlock id="mcu">
            <BakePart {...place(U1)}>
              <IcQfp package="qfp" pins={64} code="CM4F-512K" dateCode="2634" />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="depuracao">
            <BakePart {...place(U2)}>
              <IcQfp package="qfp" pins={32} code="SWD" dateCode="2630" />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="alimentacao">
            <BakePart {...place(REG)}>
              <Sot223 lines={['LDO', '3V3']} />
            </BakePart>
            <BakePart {...place(Q1)}>
              <Sot23 lines={['P1']} />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="clock">
            <BakePart {...place(Y2)}>
              <WatchCrystal />
            </BakePart>
          </BakeBlock>
          {leds.map((l) => (
            <BakeBlock key={l.block} id={l.block}>
              <BakePart {...place(l.at)}>
                <SmdLed
                  light={l.color.light}
                  lens={l.level > 0 ? l.color.lens : UNLIT[l.block]}
                  brightness={l.level}
                />
              </BakePart>
            </BakeBlock>
          ))}
          {BLOCKS.filter((b) => CHIPS.some((c) => c.block === b)).map((b) => (
            <BakeBlock key={b} id={b}>
              <BakePart position={[0, T, 0]}>
                <ChipParts items={chipItems(b)} />
              </BakePart>
            </BakeBlock>
          ))}
        </BakeLayer>

        <BakeLayer
          lift={LIFT_MID}
          delay={0.08}
          extras={
            <>
              <Anchor name="cx-y1" position={s(Y1, 3.8)} />
              <Anchor name="cx-reset" position={s(B_RESET, 5.2)} />
              <Anchor name="cx-user" position={s(B_USER, 5.2)} />
              <Anchor name="cx-usb" position={s(USB, 3.4)} />
            </>
          }
        >
          <BakeBlock id="clock">
            <BakePart {...place(Y1)}>
              <CrystalHc49 label="8.000" />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="alimentacao">
            <BakePart {...place(C_IN, 90)}>
              <SmdElectrolytic label="47" volts="16V" />
            </BakePart>
            <BakePart {...place(C_OUT, 90)}>
              <SmdElectrolytic label="47" volts="16V" />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="reset">
            <BakePart {...place(B_RESET, 0, -3.5)}>
              <TactileButton size={6} capColor="preto" />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="pinos">
            <BakePart {...place(B_USER, 0, -3.5)}>
              <TactileButton size={6} pressed={p.button} capColor="azul" />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="depuracao">
            <BakePart {...place(Y3)}>
              <CrystalHc49 label="8.000" />
            </BakePart>
            <BakePart {...place(USB, -90)}>
              <UsbCReceptacle />
            </BakePart>
          </BakeBlock>
        </BakeLayer>

        <BakeLayer
          lift={LIFT_TALL}
          delay={0.16}
          extras={<Anchor name="cx-pins" position={s([ROW_X + 12, ROW_TOP], 8.6)} />}
        >
          <BakeBlock id="pinos">
            <BakePart {...place([ROW_X, ROW_TOP])}>
              <FemaleHeader pins={ROWS} />
            </BakePart>
            <BakePart {...place([ROW_X, ROW_BOTTOM])}>
              <FemaleHeader pins={ROWS} />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="depuracao">
            <BakePart {...place(SWD, 90, -3)}>
              <PinHeader rows={1} pins={5} jumperAt={-1} plated="ouro" />
            </BakePart>
          </BakeBlock>
        </BakeLayer>
      </BatchRoot>
      <FocusRings block={p.focus} />
    </group>
  );
}

/** Water-clear lenses look grey-tinted when dark, never like a lit one. */
const UNLIT = { alimentacao: '#5a3330', depuracao: '#5a4a2a', leds: '#2c4a38' } as const;

/** What a focus circles on the board: centre, width, depth (mm). */
const RINGS: Record<CortexBlock, [Point, number, number][]> = {
  nenhum: [],
  mcu: [[U1, 16, 16]],
  alimentacao: [
    [REG, 11, 11],
    [[30, 28.5], 9.5, 18],
  ],
  clock: [[Y1, 14.5, 8]],
  reset: [[B_RESET, 9.5, 9.5]],
  depuracao: [
    [[12.5, 36], 15, 20],
    [SWD, 6, 15],
  ],
  pinos: [
    [[ROW_X, ROW_TOP], 54, 6],
    [[ROW_X, ROW_BOTTOM], 54, 6],
  ],
  leds: [[LED_USER, 7, 6]],
};

/** A lit outline on the board around the block in focus; everything keeps its real color. */
function FocusRings({ block }: { block: CortexBlock }) {
  const geometry = useDisposable(
    () =>
      mergeAll(
        RINGS[block].length
          ? RINGS[block].map(([at, w, d]) => {
              const shape = new Shape();
              outline(shape, w, d, 2);
              const hole = new Path();
              outline(hole, w - 1.1, d - 1.1, 1.5);
              shape.holes.push(hole);
              return new ShapeGeometry(shape, 12)
                .rotateX(-Math.PI / 2)
                .translate(...spot(at, 0.06));
            })
          : [new PlaneGeometry(0.001, 0.001)],
      ),
    [block],
  );
  if (block === 'nenhum') return null;
  return (
    <mesh geometry={geometry} userData={{ noShadow: true }}>
      <Material color="#ffb020" roughness={0.5} emissive="#ffb020" emissiveIntensity={1.6} />
    </mesh>
  );
}

function outline(path: Path, w: number, d: number, r: number) {
  const x = w / 2;
  const y = d / 2;
  path.moveTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  path.absarc(x - r, -y + r, r, Math.PI * 1.5, Math.PI * 2, false);
  path.closePath();
}

/** 32,768 kHz crystal, 3,2 × 1,5 mm: ceramic base with a metal lid. */
function WatchCrystal() {
  return (
    <group>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[3.2, 0.5, 1.5]} />
        <Material preset="ceramicTan" color="#8d7f6b" />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[2.9, 0.25, 1.25]} />
        <Material preset="nickel" roughness={0.25} />
      </mesh>
    </group>
  );
}
