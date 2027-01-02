/**
 * The undocumented board of module 52 (engenharia reversa): a four-channel
 * controller, 80 × 50 mm, green mask, ENIG (gold) finish. Cortex-M4
 * microcontroller in LQFP-64 (10 × 10 mm), 4 MB SPI flash in SOIC-8, RS-485
 * transceiver in SOIC-8, 3,3 V regulator in SOT-223, 8 MHz HC-49/S crystal,
 * four SOT-23 MOSFETs, a 6-way terminal (12 V and the outputs), a 2-way
 * terminal (RS-485), four unpopulated holes of a factory serial port (J3) and
 * five gold SWD test pads (J4). Positions match `src/lessons/m52/placa.ts`
 * (mm from the top-left corner). Generic codes on the chips: no brands.
 */
import { GlowSprite } from '../fx/glow';
import { Anchor } from '../core/view';
import {
  boardPoint,
  type PcbLayout,
  type PcbPad,
  type PcbSilk,
  type PcbTrace,
  type Point,
} from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { BoardProbes, FocusRings } from './_board-bench';
import { BakeBlock, BakeLayer, BakePart, BatchRoot } from './_gate-batch';
import {
  ChipParts,
  CrystalHc49,
  pinRow,
  SmdElectrolytic,
  SmdLed,
  SMD_LED_TOP,
  Sot223,
  Sot23,
  type ChipItem,
} from './_mcu-parts';
import IcQfp from './ic-qfp';
import { LED_COLORS } from './led';
import PinHeader from './pin-header';
import ScrewTerminal from './screw-terminal';

export interface UndocumentedBoardProps {
  /** Board powered: the power LED is lit. */
  power?: boolean;
  /** A 4-pin header soldered on J3 (the serial port found in lesson 52.3). */
  header?: boolean;
  /** Part circled on the board: U1, U2, U3, U4, Y1, Q1, J1, J3 or J4. */
  focus?: string;
  /** Pad of J3 (1 to 4) with the red probe on it; 0 takes the probes away. */
  probe?: number;
  /** Annotations with what each part turned out to be. */
  labels?: boolean;
}

const W = 80;
const H = 50;
const T = 1.6;
const BASE = 3.5;

const U1: Point = [40, 24];
const U2: Point = [62, 14];
const U3: Point = [16, 12];
const U4: Point = [62, 36];
const Y1: Point = [28, 17];
const J1: Point = [6, 25];
const J5: Point = [75, 40];
const J3: Point = [52, 45.5];
const J4: Point = [70, 24];
const LED: Point = [20, 30];
const QS: Point[] = [24, 30, 36, 42].map((x): Point => [x, 42]);
const C_IN: Point = [11, 5];
const C_OUT: Point = [24, 6];

const J3_PADS: Point[] = pinRow(4).map((dx): Point => [J3[0] + dx, J3[1]]);
const J4_PADS: Point[] = pinRow(5).map((dy): Point => [J4[0], J4[1] + dy]);

type P4 = [number, number, number, number];
const local = (at: Point, [x, y]: [number, number]): Point => [at[0] + x, at[1] + y];
const smd = (at: Point, list: P4[], net?: string): PcbPad[] =>
  list.map(([x, y, w, h]) => ({
    at: local(at, [x, y]),
    size: [w, h] as Point,
    shape: 'rect' as const,
    ...(net ? { net } : {}),
  }));

const QFP64: P4[] = [0, 1, 2, 3].flatMap((side) =>
  pinRow(16, 0.5).map((t): P4 => {
    const d = 5.75;
    if (side === 0) return [t, d, 0.28, 1.4];
    if (side === 1) return [d, -t, 1.4, 0.28];
    if (side === 2) return [-t, -d, 0.28, 1.4];
    return [-d, t, 1.4, 0.28];
  }),
);
const SOIC8: P4[] = [-1, 1].flatMap((s) => pinRow(4, 1.27).map((x): P4 => [x, s * 2.7, 0.6, 1.55]));
const SOT223: P4[] = [...pinRow(3, 2.3).map((x): P4 => [x, 2.95, 1.0, 1.8]), [0, -2.95, 3.3, 1.8]];
const SOT23: P4[] = [
  [-0.95, 1.05, 0.8, 0.9],
  [0.95, 1.05, 0.8, 0.9],
  [0, -1.05, 0.8, 0.9],
];

const CHIPS: { at: Point; deg?: number; size: '0603' | '0805'; kind: 'r' | 'c' }[] = [
  { at: [33, 14], size: '0603', kind: 'c' },
  { at: [33, 20], size: '0603', kind: 'c' },
  { at: [58, 9], size: '0603', kind: 'c' },
  { at: [58, 40], size: '0603', kind: 'c' },
  { at: [68, 36], deg: 90, size: '0805', kind: 'r' },
  { at: [46, 16], size: '0603', kind: 'c' },
  { at: [46, 32], size: '0603', kind: 'c' },
  { at: [23, 30], size: '0603', kind: 'r' },
  ...QS.map((q) => ({
    at: [q[0], q[1] - 3.2] as Point,
    deg: 90,
    size: '0603' as const,
    kind: 'r' as const,
  })),
];

function layout(): PcbLayout {
  const pads: PcbPad[] = [
    ...smd(U1, QFP64),
    ...smd(U2, SOIC8),
    ...smd(U4, SOIC8),
    ...smd(U3, SOT223),
    ...QS.flatMap((q) => smd(q, SOT23)),
    ...smd(LED, [
      [-0.9, 0, 0.9, 1.3],
      [0.9, 0, 0.9, 1.3],
    ]),
    ...smd(C_IN, [
      [-2.65, 0, 2.6, 1.6],
      [2.65, 0, 2.6, 1.6],
    ]),
    ...smd(C_OUT, [
      [-2.65, 0, 2.6, 1.6],
      [2.65, 0, 2.6, 1.6],
    ]),
    ...CHIPS.flatMap((c) => {
      const x = c.size === '0603' ? 0.8 : 0.95;
      const v = c.deg === 90;
      return smd(c.at, [
        v ? [0, -x, 0.95, 0.9] : [-x, 0, 0.9, 0.95],
        v ? [0, x, 0.95, 0.9] : [x, 0, 0.9, 0.95],
      ]);
    }),
    // Crystal leads, terminals, the J3 holes and the J4 test pads.
    ...pinRow(2, 4.88).map((dx): PcbPad => ({ at: [Y1[0] + dx, Y1[1]], drill: 0.8, size: 1.6 })),
    ...pinRow(6, 5.08).map((dy, i): PcbPad => ({
      at: [J1[0], J1[1] + dy],
      drill: 1.3,
      size: 2.6,
      ...(i === 1 ? { net: 'GND' } : {}),
      solder: true,
    })),
    ...pinRow(2, 5.08).map((dy): PcbPad => ({
      at: [J5[0], J5[1] + dy],
      drill: 1.3,
      size: 2.6,
      solder: true,
    })),
    ...J3_PADS.map((at, i): PcbPad => ({
      id: `J3.${i + 1}`,
      at,
      drill: 1.0,
      size: 1.8,
      ...(i === 0 ? { shape: 'square' as const } : {}),
      ...(i === 3 ? { net: 'GND' } : {}),
    })),
    ...J4_PADS.map((at, i): PcbPad => ({
      id: `J4.${i + 1}`,
      at,
      size: 1.5,
      shape: 'round' as const,
    })),
  ];

  const traces: PcbTrace[] = [
    // 12 V to the regulator, 3,3 V out to the microcontroller.
    {
      points: [
        [J1[0], J1[1] - 12.7],
        [J1[0] + 4, 9.5],
        [U3[0] - 2.3, 9.5],
        [U3[0] - 2.3, U3[1] + 2.95],
      ],
      width: 1.0,
    },
    {
      points: [
        [U3[0], U3[1] - 2.95],
        [U3[0], 3.5],
        [30, 3.5],
        [34, 7],
        [34, 16.5],
      ],
      width: 0.6,
    },
    // Crystal to OSC_IN/OSC_OUT.
    {
      points: [
        [Y1[0] + 2.44, Y1[1]],
        [U1[0] - 5.75, U1[1] - 7 * 0.5 - 0.25],
      ],
      width: 0.25,
    },
    {
      points: [
        [Y1[0] - 2.44, Y1[1]],
        [Y1[0] - 2.44, 20.5],
        [U1[0] - 5.75, U1[1] - 6 * 0.5 - 0.25],
      ],
      width: 0.25,
    },
    // SPI to the flash (four lines).
    ...[0, 1, 2, 3].map((k): PcbTrace => ({
      points: [
        [U1[0] + 5.75, U1[1] - 3.75 + k * 0.5],
        [52 + k * 0.6, 17 - k * 0.6],
        [U2[0] - 1.9 + k * 1.27, 17 - k * 0.6],
        [U2[0] - 1.9 + k * 1.27, U2[1] + 2.7],
      ],
      width: 0.22,
    })),
    // UART to the RS-485 transceiver, and A/B to J5.
    ...[0, 1, 2].map((k): PcbTrace => ({
      points: [
        [U1[0] + 5.75, U1[1] + 2.25 + k * 0.5],
        [52 + k * 0.6, 31 + k * 0.6],
        [U4[0] - 1.9 + k * 1.27, 31 + k * 0.6],
        [U4[0] - 1.9 + k * 1.27, U4[1] - 2.7],
      ],
      width: 0.22,
    })),
    {
      points: [
        [U4[0] + 0.635, U4[1] + 2.7],
        [U4[0] + 0.635, 41],
        [70, 41],
        [73, 37.46],
        [J5[0], J5[1] - 2.54],
      ],
      width: 0.4,
    },
    {
      points: [
        [U4[0] - 0.635, U4[1] + 2.7],
        [U4[0] - 0.635, 43.5],
        [J5[0], 43.5],
        [J5[0], J5[1] + 2.54],
      ],
      width: 0.4,
    },
    // Gates of the MOSFETs and the outputs to J1.
    ...QS.map((q, i): PcbTrace => ({
      points: [
        [q[0], q[1] - 4.0],
        [q[0], 33 - i * 0.6],
        [U1[0] - 5.75 + i * 0.5, 33 - i * 0.6],
        [U1[0] - 3.75 + i * 0.5, U1[1] + 5.75],
      ],
      width: 0.22,
    })),
    ...QS.map((q, i): PcbTrace => ({
      points: [
        [q[0], q[1] + 1.05],
        [q[0], 47.5 - i * 1.3],
        [12, 47.5 - i * 1.3],
        [J1[0] + 2, J1[1] + 2.54 + i * 5.08 - 5.08],
        [J1[0], J1[1] + 2.54 + i * 5.08 - 5.08],
      ],
      width: 0.8,
    })),
    // J3 to the microcontroller (TX and RX) and to 3,3 V; J4 to PA13 and PA14.
    { points: [J3_PADS[1]!, [J3_PADS[1]![0], 40], [U1[0] + 3.25, U1[1] + 5.75]], width: 0.25 },
    { points: [J3_PADS[2]!, [J3_PADS[2]![0], 39], [U1[0] + 3.75, U1[1] + 5.75]], width: 0.25 },
    {
      points: [
        J3_PADS[0]!,
        [J3_PADS[0]![0], 38],
        [30, 38],
        [30, 30],
        [U3[0] + 6, 30],
        [U3[0] + 6, U3[1] - 2.95],
        [U3[0], U3[1] - 2.95],
      ],
      width: 0.4,
    },
    { points: [J4_PADS[1]!, [U1[0] + 5.75, U1[1] - 2.25]], width: 0.22 },
    { points: [J4_PADS[2]!, [U1[0] + 5.75, U1[1] - 1.75]], width: 0.22 },
  ];

  const text = (at: Point, value: string, size = 1.1): PcbSilk => ({
    kind: 'text',
    at,
    text: value,
    size,
  });
  const silk: PcbSilk[] = [
    text([U1[0], U1[1] - 8.2], 'U1'),
    text([U2[0], U2[1] - 4.6], 'U2'),
    text([U4[0], U4[1] + 4.7], 'U4'),
    text([U3[0] + 5, U3[1] + 4.6], 'U3'),
    text([Y1[0], Y1[1] - 3.6], 'Y1'),
    text([J1[0] + 5.2, J1[1] - 15], 'J1'),
    text([J5[0] - 4.8, J5[1] - 6], 'J5'),
    text([J3[0] - 7.5, J3[1]], 'J3'),
    text([J4[0], J4[1] - 7.6], 'J4'),
    text([LED[0], LED[1] - 1.8], 'D1', 0.9),
    ...QS.map((q, i) => text([q[0], q[1] + 2.7], `Q${i + 1}`, 0.9)),
    ...['+12V', 'GND', 'S1', 'S2', 'S3', 'S4'].map((l, i) =>
      text([J1[0] + 6.2, J1[1] + (i - 2.5) * 5.08], l, 0.9),
    ),
    text([36, 48], 'CTRL-4  REV B', 1.2),
    { kind: 'rect', at: U2, size: [6.4, 6.9], width: 0.12 },
    { kind: 'rect', at: U4, size: [6.4, 6.9], width: 0.12 },
    { kind: 'circle', at: [U1[0] - 4.2, U1[1] - 4.2], r: 0.4, fill: true },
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
    vias: [
      [50, 6],
      [70, 8],
      [52, 28],
      [30, 44],
      [12, 44],
      [66, 46],
    ].map((at) => ({ at: at as Point, net: 'GND' })),
    holes: [
      { at: [3, 3], drill: 3.2 },
      { at: [77, 3], drill: 3.2 },
      { at: [3, 47], drill: 3.2 },
      { at: [77, 47], drill: 3.2 },
    ],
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
const BLOCKS = ['all'];
const LIFT_LOW: Vec3 = [0, 40, -20];
const LIFT_MID: Vec3 = [0, 56, -28];

/** Placement in BatchRoot space (the board's own space). */
function place(point: Point, deg = 0, up = 0) {
  const [x, y, z] = boardPoint(LAYOUT, point);
  return { position: [x, y + up, z] as Vec3, rotation: [0, (deg * Math.PI) / 180, 0] as Vec3 };
}
const spot = (point: Point, up = 0): Vec3 => place(point, 0, up).position;

const chipItems = (): ChipItem[] =>
  CHIPS.map((c) => {
    const [x, , z] = spot(c.at);
    return { at: [x, z], rot: c.deg ?? 0, size: c.size, kind: c.kind };
  });

/** What a focus circles: centre, width, depth (mm). */
const RINGS: Record<string, [Point, number, number]> = {
  U1: [U1, 15, 15],
  U2: [U2, 8, 9.4],
  U3: [U3, 9, 10.4],
  U4: [U4, 8, 9.4],
  Y1: [Y1, 13.6, 7.4],
  Q1: [QS[0]!, 5, 5.4],
  J1: [J1, 11.4, 33.4],
  J3: [J3, 13, 4.4],
  J4: [J4, 4.2, 14],
};

const resolve = (props: PartProps) =>
  ({ ...meta.defaults, ...props }) as Required<UndocumentedBoardProps>;

const NOTES: [string, string][] = [
  ['ub-u1', 'U1: microcontrolador Cortex-M4 (LQFP-64)'],
  ['ub-u2', 'U2: memória flash SPI de 4 MB (SOIC-8)'],
  ['ub-u3', 'U3: regulador de 3,3 V (SOT-223)'],
  ['ub-u4', 'U4: transceptor RS-485 (SOIC-8)'],
  ['ub-y1', 'Y1: cristal de 8 MHz'],
  ['ub-q', 'Q1 a Q4: MOSFETs das saídas'],
  ['ub-j1', 'J1: 12 V e as quatro saídas'],
  ['ub-j5', 'J5: RS-485 (A e B)'],
  ['ub-j3', 'J3: serial de fábrica (3,3 V, RX, TX, GND)'],
  ['ub-j4', 'J4: pads da porta SWD'],
];

export const meta: PartMeta = {
  id: 'undocumented-board',
  label: 'Placa sem documentação (controlador de 4 canais)',
  category: 'placas',
  summary:
    'Placa de controle de 80 × 50 mm usada no módulo de engenharia reversa: microcontrolador, flash SPI, RS-485, regulador, cristal, quatro MOSFETs e as portas escondidas de serial e SWD.',
  defaults: { power: false, header: false, focus: 'nenhum', probe: 0, labels: true },
  controls: {
    power: { kind: 'toggle', label: 'Placa alimentada' },
    header: { kind: 'toggle', label: 'Barra de pinos soldada no J3' },
    focus: {
      kind: 'select',
      label: 'Destacar',
      options: [
        { value: 'nenhum', label: 'Placa inteira' },
        ...Object.keys(RINGS).map((value) => ({ value, label: value })),
      ],
    },
    probe: { kind: 'number', label: 'Ponta de prova no pad do J3', min: 0, max: 4, step: 1 },
    labels: { kind: 'toggle', label: 'Anotações com o que cada peça é' },
  },
  annotations: (props) => {
    const p = resolve(props);
    if (!p.labels) return [];
    const list: PartAnnotation[] = NOTES.map(([anchor, text]) => ({ at: [0, 0, 0], anchor, text }));
    list.push(
      {
        at: [0, 0, 0],
        anchor: 'pcb-copper',
        text: 'Cobre: trilhas e plano de terra embaixo',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'pcb-substrate', text: 'FR-4 de 1,6 mm', exploded: true },
    );
    return list;
  },
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return [
      'Placa verde de 80 × 50 mm, sem esquema: microcontrolador quadrado de 64 terminais no centro, memória flash e transceptor RS-485 de 8 terminais à direita, regulador e cristal à esquerda, quatro transistores pequenos em fila embaixo, borne de 6 vias na borda esquerda e de 2 vias na direita.',
      p.header
        ? 'Uma barra de 4 pinos foi soldada nos furos J3, a serial de fábrica.'
        : 'Embaixo, quatro furos vazios em linha (J3); à direita, cinco pads dourados em coluna (J4).',
      RINGS[p.focus] ? `Em destaque: ${p.focus}.` : '',
      p.probe > 0
        ? `A ponta de prova vermelha está no pad ${p.probe} do J3; a preta, no terra da placa.`
        : '',
      p.power ? 'Placa alimentada: LED D1 aceso.' : 'Placa desligada.',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.25, 1.35, 0.9],
  stage: { margin: 0.95 },
};

export default function UndocumentedBoard(props: UndocumentedBoardProps) {
  const p = resolve(props as PartProps);
  const s = spot;
  return (
    <group position={[0, BASE, 0]}>
      <BatchRoot blocks={BLOCKS} cutNormal={[0, 0, -1]} cutThrough={[0, 0, 0]}>
        <PrintedCircuitBoard layout={LAYOUT} />
        <BakeLayer
          lift={LIFT_LOW}
          extras={
            <>
              <Anchor name="ub-u1" position={s(U1, 1.5)} />
              <Anchor name="ub-u2" position={s(U2, 1.5)} />
              <Anchor name="ub-u3" position={s(U3, 1.8)} />
              <Anchor name="ub-u4" position={s(U4, 1.5)} />
              <Anchor name="ub-q" position={s(QS[1]!, 1.2)} />
              <Anchor name="ub-j4" position={s(J4, 0.2)} />
              <GlowSprite
                always
                color={LED_COLORS.verde.light}
                intensity={p.power ? 0.8 : 0}
                size={5}
                position={s(LED, SMD_LED_TOP + 0.3)}
              />
            </>
          }
        >
          <BakeBlock id="all">
            <BakePart {...place(U1)}>
              <IcQfp package="qfp" pins={64} code="CM4-64" dateCode="2346" />
            </BakePart>
            <BakePart {...place(U2)}>
              <IcQfp package="soic" pins={8} code="SPI 32M" dateCode="2351" />
            </BakePart>
            <BakePart {...place(U4)}>
              <IcQfp package="soic" pins={8} code="RS-485" dateCode="2338" />
            </BakePart>
            <BakePart {...place(U3, 180)}>
              <Sot223 lines={['LDO', '3V3']} />
            </BakePart>
            {QS.map((q) => (
              <BakePart key={q[0]} {...place(q, 180)}>
                <Sot23 lines={['N1']} />
              </BakePart>
            ))}
            <BakePart {...place(LED)}>
              <SmdLed
                light={LED_COLORS.verde.light}
                lens={LED_COLORS.verde.lens}
                brightness={p.power ? 1 : 0}
              />
            </BakePart>
            <BakePart position={[0, T, 0]}>
              <ChipParts items={chipItems()} />
            </BakePart>
          </BakeBlock>
        </BakeLayer>
        <BakeLayer
          lift={LIFT_MID}
          delay={0.08}
          extras={
            <>
              <Anchor name="ub-y1" position={s(Y1, 3.8)} />
              <Anchor name="ub-j1" position={s(J1, 11)} />
              <Anchor name="ub-j5" position={s(J5, 11)} />
              <Anchor name="ub-j3" position={s(J3, p.header ? 9 : 0.3)} />
            </>
          }
        >
          <BakeBlock id="all">
            <BakePart {...place(Y1)}>
              <CrystalHc49 label="8.000" />
            </BakePart>
            <BakePart {...place(C_IN)}>
              <SmdElectrolytic label="100" volts="25V" />
            </BakePart>
            <BakePart {...place(C_OUT)}>
              <SmdElectrolytic label="47" volts="16V" />
            </BakePart>
            <BakePart {...place(J1, -90, -3.5)}>
              <ScrewTerminal ways={6} pitch={5.08} color="verde" screwTurns={0} />
            </BakePart>
            <BakePart {...place(J5, 90, -3.5)}>
              <ScrewTerminal ways={2} pitch={5.08} color="verde" screwTurns={0} />
            </BakePart>
            {p.header && (
              <BakePart {...place(J3, 0, -3)}>
                <PinHeader rows={1} pins={4} jumperAt={-1} plated="ouro" />
              </BakePart>
            )}
          </BakeBlock>
        </BakeLayer>
      </BatchRoot>
      {RINGS[p.focus] && (
        <FocusRings rings={[RINGS[p.focus]!].map(([at, w, d]) => ({ at: s(at, 0.06), w, d }))} />
      )}
      {p.probe > 0 && (
        <BoardProbes
          red={s(J3_PADS[p.probe - 1] ?? J3_PADS[0]!, 0.05)}
          black={s([3, 45.2], 0.05)}
        />
      )}
    </group>
  );
}
