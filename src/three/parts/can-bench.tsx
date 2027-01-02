/**
 * Three CAN nodes on one twisted pair (lesson 40.5): each node is a small
 * board with a microcontroller, the CAN controller's transceiver in an SO-8
 * and a two-way terminal; 120 Ω resistors sit only at the two ends of the
 * bus. The pair keeps the usual CANH yellow, CANL green code. LEDs show each
 * node's state, and a node in bus-off goes silent without stopping the others.
 */
import { useMemo } from 'react';
import { CatmullRomCurve3, Vector3 } from 'three';
import { Anchor } from '../core/view';
import { GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import type { PcbLayout, PcbPad, Point } from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { ChipParts, CrystalHc49, SmdLed, SMD_LED_TOP } from './_mcu-parts';
import { BakeBlock, BakeLayer, BakePart, BatchRoot } from './_gate-batch';
import IcQfp from './ic-qfp';
import Resistor from './resistor';
import ScrewTerminal from './screw-terminal';

export type CanNodeState = 'ativo' | 'passivo' | 'bus-off';

export interface CanBenchProps {
  /** Nodes agree on the bit timing; otherwise every node sees error frames. */
  sync?: boolean;
  /** Error state of node B. */
  state?: CanNodeState;
  /** 120 Ω resistors at the two ends. */
  terminated?: boolean;
}

const W = 52;
const H = 36;
const T = 1.6;
/** Standoff height under the boards. */
const LIFT = 4;

const at = (x: number, y: number, h = T): Vec3 => [x - W / 2, h, y - H / 2];

const MCU: Point = [13, 14];
const XCVR: Point = [33, 14];
const TERM: Point = [33, 29];
const OSC: Point = [13, 27.5];
const LED_OK: Point = [44.5, 8];
const LED_ERR: Point = [44.5, 13];
/** Ends of the terminating resistor. */
const RT: [Point, Point] = [
  [45.5, 19],
  [45.5, 29.16],
];

function nodeLayout(name: string): PcbLayout {
  const soic: PcbPad[] = [-1, 1].flatMap((s) =>
    [-1.5, -0.5, 0.5, 1.5].map((k) => ({
      at: [XCVR[0] + k * 1.27, XCVR[1] + s * 2.7] as Point,
      size: [0.6, 1.5] as Point,
      shape: 'rect' as const,
    })),
  );
  const qfp: PcbPad[] = Array.from({ length: 8 }, (_, i) => (i - 3.5) * 0.8).flatMap((o) => [
    { at: [MCU[0] + o, MCU[1] - 4.3] as Point, size: [0.45, 1.2] as Point, shape: 'rect' as const },
    { at: [MCU[0] + o, MCU[1] + 4.3] as Point, size: [0.45, 1.2] as Point, shape: 'rect' as const },
    { at: [MCU[0] - 4.3, MCU[1] + o] as Point, size: [1.2, 0.45] as Point, shape: 'rect' as const },
    { at: [MCU[0] + 4.3, MCU[1] + o] as Point, size: [1.2, 0.45] as Point, shape: 'rect' as const },
  ]);
  const h: Point = [TERM[0] - 2.54, TERM[1]];
  const l: Point = [TERM[0] + 2.54, TERM[1]];
  return {
    width: W,
    height: H,
    thickness: T,
    corner: 2.5,
    copper: 'both',
    mask: 'preta',
    finish: 'enig',
    pads: [
      ...soic,
      ...qfp,
      { at: h, size: 2.4, drill: 1.3, net: 'H' },
      { at: l, size: 2.4, drill: 1.3, net: 'L' },
      { at: RT[0], size: 1.9, drill: 0.9, net: 'H' },
      { at: RT[1], size: 1.9, drill: 0.9, net: 'L' },
      { at: [OSC[0] - 2.44, OSC[1]], size: 1.6, drill: 0.8 },
      { at: [OSC[0] + 2.44, OSC[1]], size: 1.6, drill: 0.8 },
    ],
    traces: [
      // TXD and RXD, from the controller to the transceiver.
      {
        points: [
          [MCU[0] + 4.8, MCU[1] - 0.4],
          [24, 13.6],
          [27, 10],
          [30.4, 10],
          [XCVR[0] - 1.9, 11.3],
        ],
        width: 0.3,
      },
      {
        points: [
          [MCU[0] + 4.8, MCU[1] + 0.4],
          [25, 14.4],
          [28, 18],
          [30.4, 18],
          [XCVR[0] - 1.9, 16.7],
        ],
        width: 0.3,
      },
      // CANH and CANL, side by side to the terminal and to the resistor.
      { points: [[XCVR[0] - 0.63, 16.7], [32.4, 21], [30.46, 23], h], width: 0.5, net: 'H' },
      { points: [[XCVR[0] + 0.63, 16.7], [33.6, 21], [35.54, 23], l], width: 0.5, net: 'L' },
      {
        points: [[30.46, 24], [33, 21.6], [42, 21.6], RT[0]],
        width: 0.5,
        net: 'H',
        side: 'bottom',
      },
      { points: [l, RT[1]], width: 0.5, net: 'L', side: 'bottom' },
      {
        points: [
          [OSC[0] - 2.44, OSC[1]],
          [OSC[0] - 1.2, 21],
          [OSC[0] - 1.2, MCU[1] + 4.6],
        ],
        width: 0.25,
      },
      {
        points: [
          [OSC[0] + 2.44, OSC[1]],
          [OSC[0] - 0.4, 21],
          [OSC[0] - 0.4, MCU[1] + 4.6],
        ],
        width: 0.25,
      },
    ],
    holes: [
      [3.2, 3.2],
      [W - 3.2, 3.2],
      [3.2, H - 3.2],
      [W - 3.2, H - 3.2],
    ].map((p) => ({ at: p as Point, drill: 2.7 })),
    silk: [
      { kind: 'text', at: [24, 4], text: name, size: 2.6 },
      { kind: 'text', at: [XCVR[0], 8.4], text: 'TRANSCEPTOR', size: 0.95 },
      { kind: 'text', at: [26.4, 27], text: 'CANH', size: 1, align: 'right' },
      { kind: 'text', at: [39.3, 24.4], text: 'CANL', size: 1, align: 'left' },
      { kind: 'text', at: [47.4, 8.4], text: 'OK', size: 1, align: 'left' },
      { kind: 'text', at: [47.4, 13.4], text: 'ERR', size: 1, align: 'left' },
      { kind: 'text', at: [48.2, 24], text: '120 Ω', size: 1.05, rotation: 90 },
      {
        kind: 'line',
        points: [
          [43.7, 21],
          [43.7, 27.2],
          [47, 27.2],
          [47, 21],
        ],
        closed: true,
        width: 0.15,
      },
    ],
  };
}

/** Boards, left to right; the middle one is a stub of the bus, without a resistor. */
const NODES = [
  { id: 'A', x: -74, z: 6, turn: 0.1, end: true },
  { id: 'C', x: 0, z: -14, turn: 0, end: false },
  { id: 'B', x: 74, z: 6, turn: -0.1, end: true },
] as const;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    sync: p.sync !== false,
    state: (p.state === 'passivo' || p.state === 'bus-off' ? p.state : 'ativo') as CanNodeState,
    terminated: p.terminated !== false,
  };
};

export const meta: PartMeta = {
  id: 'can-bench',
  label: 'Rede CAN com três nós',
  category: 'placas',
  summary:
    'Três placas no mesmo par trançado, cada uma com seu transceptor, e os resistores de 120 Ω só nas duas pontas do barramento.',
  defaults: { sync: true, state: 'ativo', terminated: true },
  controls: {
    state: {
      kind: 'select',
      label: 'Nó B',
      options: [
        { value: 'ativo', label: 'Erro ativo (normal)' },
        { value: 'passivo', label: 'Erro passivo' },
        { value: 'bus-off', label: 'Bus-off' },
      ],
    },
    sync: { kind: 'toggle', label: 'Mesma taxa nos nós' },
    terminated: { kind: 'toggle', label: 'Resistores nas pontas' },
  },
  annotations: (props) => {
    const p = resolve(props);
    return [
      {
        at: [0, 0, 0],
        anchor: 'cb-xcvr',
        text: 'Transceptor: converte TXD e RXD no par diferencial',
      },
      { at: [0, 0, 0], anchor: 'cb-mcu', text: 'Microcontrolador com o controlador CAN' },
      { at: [0, 0, 0], anchor: 'cb-pair', text: 'Par trançado: CANH (amarelo) e CANL (verde)' },
      ...(p.terminated
        ? [
            {
              at: [0, 0, 0] as Vec3,
              anchor: 'cb-rt',
              text: 'Resistor de 120 Ω, só nas duas pontas',
            },
          ]
        : []),
      { at: [0, 0, 0], anchor: 'cb-led', text: 'LEDs de estado do nó B' },
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    return `Três placas ligadas ao mesmo par trançado, CANH amarelo e CANL verde. ${
      p.terminated ? 'Há um resistor de 120 ohms em cada ponta.' : 'As pontas estão sem resistor.'
    } ${
      !p.sync
        ? 'Os nós usam taxas diferentes: todos acendem o LED vermelho de erro.'
        : p.state === 'bus-off'
          ? 'O nó B está em bus-off, só com o LED vermelho; os outros dois continuam conversando.'
          : p.state === 'passivo'
            ? 'O nó B está em erro passivo, com os dois LEDs acesos.'
            : 'Os três nós conversam, com o LED verde aceso.'
    }`;
  },
  view: [0, 1.15, 0.8],
  stage: { surface: 'tapete', margin: 0.95 },
};

export default function CanBench(props: CanBenchProps) {
  const p = resolve(props as PartProps);
  return (
    <group>
      {NODES.map((n) => {
        const own = n.id === 'B' ? p.state : 'ativo';
        const ok = p.sync && own !== 'bus-off' ? 1 : 0;
        const err = !p.sync || own !== 'ativo' ? 1 : 0;
        return (
          <group key={n.id} position={[n.x, 0, n.z]} rotation={[0, n.turn, 0]}>
            <Node name={`NÓ ${n.id}`} ok={ok} err={err} resistor={n.end && p.terminated} />
            {n.id === 'A' && <Anchor name="cb-mcu" position={at(MCU[0], MCU[1], LIFT + T + 2)} />}
            {n.id === 'C' && (
              <Anchor name="cb-xcvr" position={at(XCVR[0], XCVR[1], LIFT + T + 2)} />
            )}
            {n.id === 'B' && (
              <>
                <Anchor name="cb-led" position={at(LED_ERR[0], LED_ERR[1], LIFT + T + 1)} />
                <Anchor name="cb-rt" position={at(RT[0][0], 24, LIFT + T + 3)} />
              </>
            )}
          </group>
        );
      })}
      <Bus />
    </group>
  );
}

const NODE_BLOCKS = ['no'];
const NO_LIFT: Vec3 = [0, 0, 0];

function Node({
  name,
  ok,
  err,
  resistor,
}: {
  name: string;
  ok: number;
  err: number;
  resistor: boolean;
}) {
  const layout = useMemo(() => nodeLayout(name), [name]);
  const top = LIFT + T;
  return (
    <group>
      {[
        [3.2, 3.2],
        [W - 3.2, 3.2],
        [3.2, H - 3.2],
        [W - 3.2, H - 3.2],
      ].map(([x, y]) => (
        <group key={`${x}-${y}`} position={at(x!, y!, 0)}>
          <mesh position={[0, LIFT / 2, 0]}>
            <cylinderGeometry args={[2.5, 2.5, LIFT, 6]} />
            <Material preset="brass" />
          </mesh>
          <mesh position={[0, top + 0.7, 0]}>
            <cylinderGeometry args={[2.2, 2.5, 1.4, 28]} />
            <Material preset="nickel" />
          </mesh>
          <mesh position={[0, top + 1.41, 0]}>
            <boxGeometry args={[3.2, 0.06, 0.6]} />
            <Material color="#2c2a27" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <group position={[0, LIFT, 0]}>
        <PrintedCircuitBoard layout={layout} />
      </group>
      <group position={[0, LIFT, 0]}>
        <BatchRoot blocks={NODE_BLOCKS}>
          <BakeLayer lift={NO_LIFT}>
            <BakeBlock id="no">
              <BakePart position={at(MCU[0], MCU[1])}>
                <IcQfp package="qfp" pins={32} code="MCU CAN" dateCode="2631" />
              </BakePart>
              <BakePart position={at(XCVR[0], XCVR[1])}>
                <IcQfp package="soic" pins={8} code="CAN 1M" dateCode="2628" />
              </BakePart>
              <BakePart position={at(OSC[0], OSC[1])}>
                <CrystalHc49 label="8.000" />
              </BakePart>
              <BakePart position={at(TERM[0], TERM[1], T - 3.5)}>
                <ScrewTerminal ways={2} pitch={5.08} color="verde" screwTurns={0} />
              </BakePart>
              <BakePart position={[0, T, 0]}>
                <ChipParts
                  items={[
                    { at: [20.5 - W / 2, 7.4 - H / 2], rot: 90, size: '0603', kind: 'c' },
                    { at: [6 - W / 2, 20.5 - H / 2], rot: 90, size: '0603', kind: 'c' },
                    { at: [8 - W / 2, 23.5 - H / 2], size: '0603', kind: 'c' },
                    { at: [18.4 - W / 2, 23.5 - H / 2], size: '0603', kind: 'c' },
                    { at: [37.8 - W / 2, 11 - H / 2], rot: 90, size: '0603', kind: 'c' },
                    { at: [41 - W / 2, 8 - H / 2], size: '0603', kind: 'r' },
                    { at: [41 - W / 2, 13 - H / 2], size: '0603', kind: 'r' },
                  ]}
                />
              </BakePart>
              {resistor && (
                <BakePart
                  position={[RT[0][0] - W / 2, T - 1.5, (RT[0][1] + RT[1][1]) / 2 - H / 2]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <Resistor ohms={120} tolerance={1} leads="dobrados" leadDrop={3} />
                </BakePart>
              )}
            </BakeBlock>
          </BakeLayer>
        </BatchRoot>
        {(
          [
            [LED_OK, '#35ff6a', '#3a7a4a', ok],
            [LED_ERR, '#ff3322', '#7c302c', err],
          ] as const
        ).map(([p, light, lens, level]) => (
          <group key={light} position={at(p[0], p[1])}>
            <SmdLed light={light} lens={lens} brightness={level} />
            <GlowSprite
              color={light}
              intensity={level}
              size={11}
              position={[0, SMD_LED_TOP + 0.3, 0]}
            />
          </group>
        ))}
      </group>
    </group>
  );
}

/** Where the two conductors enter the terminal of a node, and the direction they leave. */
function entry(n: (typeof NODES)[number], k: -1 | 1, out: number): Vec3 {
  const x = TERM[0] - W / 2 + k * 2.54;
  const z = TERM[1] - H / 2 + 2 + out;
  const c = Math.cos(n.turn);
  const s = Math.sin(n.turn);
  return [n.x + x * c + z * s, LIFT + T + 2.4, n.z - x * s + z * c];
}

const PAIR_R = 0.85;
const LAY = 13;

/** The trunk in front of the boards, with a short untwisted stub into each terminal. */
function Bus() {
  const wires = useMemo(() => {
    const on = (x: number): Vec3 => [x, 1.9, 44 + Math.sin(x / 55) * 2];
    const taps = NODES.map((n) => entry(n, -1, 0)[0] + 2.54);
    const twist = (x0: number, x1: number, phase: number): Vec3[] => {
      const count = Math.max(6, Math.round(Math.abs(x1 - x0) / (LAY / 8)));
      return Array.from({ length: count + 1 }, (_, i) => {
        const x = x0 + ((x1 - x0) * i) / count;
        const [cx, cy, cz] = on(x);
        const a = ((x - x0) / LAY) * Math.PI * 2 + phase;
        return [cx, cy + Math.cos(a) * PAIR_R, cz + Math.sin(a) * PAIR_R];
      });
    };
    // Each section of the trunk runs from one terminal to the next, two wires per clamp.
    return [0, 1].flatMap((i) => {
      const a = NODES[i]!;
      const b = NODES[i + 1]!;
      const pair = ([-1, 1] as const).map((k) => {
        const phase = k === -1 ? 0 : Math.PI;
        const pa = entry(a, k, 0);
        const pb = entry(b, k, 0);
        const body = twist(taps[i]! + 13, taps[i + 1]! - 13, phase);
        const points: Vec3[] = [
          pa,
          entry(a, k, 7),
          [entry(a, k, 12)[0] + 3, 3.4, entry(a, k, 13)[2]],
          ...body,
          [entry(b, k, 12)[0] - 3, 3.4, entry(b, k, 13)[2]],
          entry(b, k, 7),
          pb,
        ];
        const curve = new CatmullRomCurve3(
          points.map((v) => new Vector3(...v)),
          false,
          'centripetal',
        );
        return {
          key: `${i}${k}`,
          color: k === -1 ? '#e9b91d' : '#2c9a4b',
          points: curve.getPoints(points.length * 2).map((v): Vec3 => [v.x, v.y, v.z]),
        };
      });
      return pair;
    });
  }, []);
  return (
    <group>
      {wires.map((w) => (
        <Wire
          key={w.key}
          points={w.points}
          radius={PAIR_R}
          smooth
          material={{ preset: 'pvc', color: w.color }}
        />
      ))}
      <Anchor name="cb-pair" position={[-34, 4, 43]} />
    </group>
  );
}
