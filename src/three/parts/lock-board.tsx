/**
 * The board of the lock of module 51, out of its case on the bench: the
 * microcontroller, the external flash, the debug header with an SWD probe,
 * the factory serial port and the motor connector. A lit frame marks the chip
 * being attacked: red when it gives its contents away, green when it refuses.
 */
import { Fragment } from 'react';
import { Anchor } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { boardPoint, type PcbLayout, type PcbPad, type Point } from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Plug } from './_dupont';
import { RoundedBox, Tag } from './_lesson-scene-kit';
import { ChipParts, CrystalHc49, pinRow, SmdLed, Sot223, type ChipItem } from './_mcu-parts';
import IcQfp from './ic-qfp';
import { LED_COLORS } from './led';
import PinHeader from './pin-header';
import ScrewTerminal from './screw-terminal';

export type LockTool = 'nenhuma' | 'swd' | 'serial' | 'garra';
export type LockOutcome = 'nenhum' | 'permitido' | 'bloqueado' | 'apagado';

export interface LockBoardProps {
  tool?: LockTool;
  outcome?: LockOutcome;
  power?: boolean;
}

const COLORS: Record<LockOutcome, string> = {
  nenhum: '#2f7fe0',
  permitido: '#ff2f20',
  bloqueado: '#1fd06a',
  apagado: '#ffa51f',
};
const TOOLS: Record<LockTool, string> = {
  nenhuma: 'Nada está ligado à placa.',
  swd: 'A sonda SWD está ligada na barra de depuração.',
  serial: 'Um conversor USB está ligado na serial de fábrica.',
  garra: 'Uma garra de teste morde a memória flash externa.',
};
const OUTCOMES: Record<LockOutcome, string> = {
  nenhum: '',
  permitido: 'Moldura vermelha: o chip entregou.',
  bloqueado: 'Moldura verde: o chip recusou.',
  apagado: 'Moldura laranja: o chip apagou a memória.',
};

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    tool: (p.tool as LockTool) in TOOLS ? (p.tool as LockTool) : 'nenhuma',
    outcome: (p.outcome as LockOutcome) in COLORS ? (p.outcome as LockOutcome) : 'nenhum',
    power: p.power !== false,
  };
};

export const meta: PartMeta = {
  id: 'lock-board',
  label: 'Placa da fechadura na bancada',
  category: 'placas',
  summary:
    'A placa de uma fechadura conectada com as três portas que um atacante procura: a depuração, a serial de fábrica e a memória externa.',
  defaults: { tool: 'swd', outcome: 'nenhum', power: true },
  controls: {
    tool: {
      kind: 'select',
      label: 'Ligado à placa',
      options: [
        { value: 'nenhuma', label: 'Nada' },
        { value: 'swd', label: 'Sonda SWD' },
        { value: 'serial', label: 'Conversor serial' },
        { value: 'garra', label: 'Garra na flash externa' },
      ],
    },
    outcome: {
      kind: 'select',
      label: 'Resposta',
      options: [
        { value: 'nenhum', label: 'Nenhuma' },
        { value: 'permitido', label: 'Entregou' },
        { value: 'bloqueado', label: 'Recusou' },
        { value: 'apagado', label: 'Apagou' },
      ],
    },
    power: { kind: 'toggle', label: 'Placa alimentada' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'lb-mcu', text: 'Microcontrolador: o firmware mora na flash interna' },
    {
      at: [0, 0, 0],
      anchor: 'lb-flash',
      text: 'Flash externa: outro chip, sem a proteção do primeiro',
    },
    { at: [0, 0, 0], anchor: 'lb-swd', text: 'Barra SWD: a porta de depuração' },
    { at: [0, 0, 0], anchor: 'lb-serial', text: 'Serial de fábrica' },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Placa da fechadura na bancada. ${TOOLS[p.tool]} ${OUTCOMES[p.outcome]}`.trim();
  },
  view: [0.14, 0.95, 1],
  stage: { surface: 'tapete', margin: 0.86 },
};

const W = 78;
const H = 52;
const T = 1.6;
const BASE = 5;
const U1: Point = [34, 27];
const U2: Point = [58, 28];
const U3: Point = [13, 12];
const Y1: Point = [20, 33];
const J1: Point = [34, 6];
const J2: Point = [62, 6];
const J3: Point = [7, 38];
const LED: Point = [70, 46];
const SWD = pinRow(5).map((d): Point => [J1[0] + d, J1[1]]);
const UART = pinRow(4).map((d): Point => [J2[0] + d, J2[1]]);

const CHIPS: { at: Point; deg?: number; kind: 'r' | 'c' }[] = [
  { at: [25, 19], kind: 'c' },
  { at: [43, 19], kind: 'c' },
  { at: [25, 38], kind: 'c' },
  { at: [43, 37], kind: 'c' },
  { at: [58, 21], kind: 'c' },
  { at: [50, 31], deg: 90, kind: 'r' },
  { at: [66, 46], kind: 'r' },
  { at: [20, 27], kind: 'c' },
  { at: [15, 27], kind: 'c' },
];

const smd = (at: Point, list: [number, number, number, number][]): PcbPad[] =>
  list.map(([x, y, w, h]) => ({ at: [at[0] + x, at[1] + y], size: [w, h], shape: 'rect' }));

const QFP = [0, 1, 2, 3].flatMap((side) =>
  pinRow(16, 0.5).map((t): [number, number, number, number] => {
    const d = 5.75;
    if (side === 0) return [t, d, 0.28, 1.4];
    if (side === 1) return [d, t, 1.4, 0.28];
    if (side === 2) return [t, -d, 0.28, 1.4];
    return [-d, t, 1.4, 0.28];
  }),
);

const LAYOUT: PcbLayout = {
  width: W,
  height: H,
  thickness: T,
  corner: 3,
  copper: 'both',
  mask: 'preto',
  finish: 'enig',
  pads: [
    ...smd(U1, QFP),
    ...smd(
      U2,
      [-1, 1].flatMap((s) =>
        pinRow(4, 1.27).map((x): [number, number, number, number] => [x, s * 2.7, 0.6, 1.55]),
      ),
    ),
    ...smd(U3, [
      ...pinRow(3, 2.3).map((x): [number, number, number, number] => [x, 2.95, 1, 1.8]),
      [0, -2.95, 3.3, 1.8],
    ]),
    ...CHIPS.flatMap((c) =>
      smd(
        c.at,
        c.deg
          ? [
              [0, -0.8, 0.95, 0.9],
              [0, 0.8, 0.95, 0.9],
            ]
          : [
              [-0.8, 0, 0.9, 0.95],
              [0.8, 0, 0.9, 0.95],
            ],
      ),
    ),
    ...smd(LED, [
      [-0.9, 0, 0.9, 1.3],
      [0.9, 0, 0.9, 1.3],
    ]),
    ...pinRow(2, 4.88).map((d): PcbPad => ({ at: [Y1[0] + d, Y1[1]], drill: 0.8, size: 1.6 })),
    ...[...SWD, ...UART].map((at): PcbPad => ({ at, drill: 1, size: 1.8 })),
    ...pinRow(3, 5.08).map((d): PcbPad => ({ at: [J3[0], J3[1] + d], drill: 1.3, size: 2.6 })),
  ],
  traces: [
    { points: [SWD[1]!, [SWD[1]![0], 14], [32.5, 15.5], [32.5, 21.3]], width: 0.25 },
    { points: [SWD[2]!, [34, 21.3]], width: 0.25 },
    { points: [SWD[3]!, [SWD[3]![0], 14], [35.5, 15.5], [35.5, 21.3]], width: 0.25 },
    { points: [UART[1]!, [UART[1]![0], 11], [49, 22], [39.7, 24]], width: 0.25 },
    { points: [UART[2]!, [UART[2]![0], 12], [51, 23.5], [42, 24.8], [39.7, 24.8]], width: 0.25 },
    ...[0, 1, 2, 3].map((k) => ({
      points: [
        [39.7, 27 + k * 0.5],
        [50 + k * 0.6, 34 - k * 0.6],
        [U2[0] - 1.9 + k * 1.27, 34 - k * 0.6],
        [U2[0] - 1.9 + k * 1.27, 30.7],
      ] as Point[],
      width: 0.22,
    })),
    {
      points: [
        [22.4, 33],
        [25, 29],
        [28.3, 29],
      ],
      width: 0.25,
    },
    {
      points: [
        [17.6, 33],
        [17.6, 30],
        [24, 28],
        [28.3, 28],
      ],
      width: 0.25,
    },
    {
      points: [
        [13, 9],
        [13, 5],
        [26, 5],
        [SWD[0]![0], 6],
      ],
      width: 0.7,
    },
    {
      points: [
        [7, 33],
        [7, 18],
        [10.7, 15],
      ],
      width: 1,
    },
    {
      points: [
        [7, 43],
        [14, 46],
        [30, 46],
        [33, 42],
        [33, 32.7],
      ],
      width: 0.5,
    },
    {
      points: [
        [36, 32.7],
        [36, 44],
        [38, 46],
        [65.2, 46],
      ],
      width: 0.25,
    },
  ],
  vias: [
    { at: [48, 42] },
    { at: [22, 12] },
    { at: [72, 20] },
    { at: [54, 14] },
    { at: [26, 43] },
    { at: [45, 12] },
  ],
  holes: [
    { at: [4, 4], drill: 3 },
    { at: [74, 4], drill: 3 },
    { at: [4, 48.5], drill: 2.6 },
    { at: [74, 39], drill: 3 },
  ],
  silk: [
    { kind: 'text', at: [34, 11], text: '3V3 DIO CLK RST GND', size: 1.15 },
    { kind: 'text', at: [62, 11], text: '3V3 RX TX GND', size: 1.15 },
    { kind: 'text', at: [J1[0] - 9, J1[1]], text: 'SWD', size: 1.4 },
    { kind: 'text', at: [J2[0] - 8.5, J2[1]], text: 'FAB', size: 1.4 },
    { kind: 'text', at: [15.5, 41], text: 'MOTOR', size: 1.4 },
    { kind: 'text', at: [53, 49], text: 'FECHADURA  REV C', size: 1.5 },
    { kind: 'text', at: [28, 17.5], text: 'U1', size: 1.1 },
    { kind: 'text', at: [63.5, 28], text: 'U2', size: 1.1 },
  ],
};

const place = (point: Point, up = 0): Vec3 => {
  const [x, y, z] = boardPoint(LAYOUT, point);
  return [x, y + up, z];
};

export default function LockBoard(props: LockBoardProps) {
  const p = resolve(props as PartProps);
  const items: ChipItem[] = CHIPS.map((c) => {
    const [x, , z] = place(c.at);
    return { at: [x, z], rot: c.deg ?? 0, size: '0603', kind: c.kind };
  });
  const target = p.tool === 'garra' ? 'flash' : p.tool === 'nenhuma' ? null : 'mcu';
  return (
    <group>
      <group position={[0, BASE, 0]}>
        <PrintedCircuitBoard layout={LAYOUT} />
        <group position={place(U1)}>
          <IcQfp package="qfp" pins={64} code="CM4-64" dateCode="2346" />
        </group>
        <group position={place(U2)}>
          <IcQfp package="soic" pins={8} code="SPI 32M" dateCode="2351" />
        </group>
        <group position={place(U3)} rotation={[0, Math.PI, 0]}>
          <Sot223 lines={['LDO', '3V3']} />
        </group>
        <group position={place(Y1)}>
          <CrystalHc49 label="8.000" />
        </group>
        <group position={place(LED)}>
          <SmdLed
            light={LED_COLORS.verde.light}
            lens={LED_COLORS.verde.lens}
            brightness={p.power ? 1 : 0}
          />
        </group>
        <group position={[0, T, 0]}>
          <ChipParts items={items} />
        </group>
        <group position={place(J1, -3)}>
          <PinHeader rows={1} pins={5} jumperAt={-1} plated="ouro" />
        </group>
        <group position={place(J2, -3)}>
          <PinHeader rows={1} pins={4} jumperAt={-1} plated="ouro" />
        </group>
        <group position={place(J3, -3.5)} rotation={[0, -Math.PI / 2, 0]}>
          <ScrewTerminal ways={3} pitch={5.08} color="verde" screwTurns={0} />
        </group>
        {target && p.outcome !== 'nenhum' && (
          <Frame
            at={place(target === 'mcu' ? U1 : U2, 0.4)}
            size={target === 'mcu' ? [17, 17] : [9.5, 11]}
            color={COLORS[p.outcome]}
          />
        )}
        <Anchor name="lb-mcu" position={place(U1, 2)} />
        <Anchor name="lb-flash" position={place(U2, 2)} />
        <Anchor name="lb-swd" position={place(SWD[2]!, 9)} />
        <Anchor name="lb-serial" position={place(UART[2]!, 9)} />
      </group>
      {[
        [4, 4],
        [74, 4],
        [4, 48.5],
        [74, 39],
      ].map((q) => {
        const [x, , z] = place(q as Point);
        return (
          <mesh key={q.join()} position={[x, BASE / 2, z]}>
            <cylinderGeometry args={[2.6, 2.6, BASE, 6]} />
            <Material preset="brass" />
          </mesh>
        );
      })}
      {p.tool === 'swd' && <Adapter pins={SWD} label="SWD" at={[-16, 0, -62]} color="#20242b" on />}
      {p.tool === 'serial' && (
        <Adapter pins={UART} label="USB-SERIAL" at={[26, 0, -62]} color="#8c1f24" on />
      )}
      {p.tool === 'garra' && <Clip />}
    </group>
  );
}

/** Lit frame around a chip. */
function Frame({ at, size: [w, d], color }: { at: Vec3; size: [number, number]; color: string }) {
  const bar = (args: Vec3, position: Vec3, key: number) => (
    <mesh key={key} position={position} userData={{ noShadow: true }}>
      <boxGeometry args={args} />
      <Material color={color} {...emission(color, 1, 2.2)} />
    </mesh>
  );
  return (
    <group position={at}>
      {bar([w, 0.5, 0.8], [0, 0, -d / 2], 0)}
      {bar([w, 0.5, 0.8], [0, 0, d / 2], 1)}
      {bar([0.8, 0.5, d], [-w / 2, 0, 0], 2)}
      {bar([0.8, 0.5, d], [w / 2, 0, 0], 3)}
      <GlowSprite color={color} intensity={0.45} size={w * 2.3} position={[0, 2, 0]} />
    </group>
  );
}

const WIRES = ['#c8261e', '#e0c020', '#2c9a4b', '#2f6fd0', '#17181a'];

/** USB adapter box behind the board, wired pin by pin to a header. */
function Adapter({
  pins,
  label,
  at: [x, , z],
  color,
  on,
}: {
  pins: Point[];
  label: string;
  at: Vec3;
  color: string;
  on: boolean;
}) {
  const n = pins.length;
  return (
    <group>
      <RoundedBox size={[30, 10, 46]} radius={2.6} position={[x, 5.2, z]}>
        <Material color={color} roughness={0.42} clearcoat={0.3} />
      </RoundedBox>
      <Tag
        text={label}
        width={24}
        height={6}
        position={[x, 10.3, z + 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#eef1f4"
      />
      <mesh position={[x + 9, 10.3, z + 14]}>
        <cylinderGeometry args={[1.3, 1.3, 0.7, 24]} />
        <Material color="#3aa0ff" {...emission('#3aa0ff', on ? 1 : 0, 2.5)} />
      </mesh>
      <mesh position={[x, 5.2, z + 23.6]}>
        <boxGeometry args={[n * 2.54 + 3, 5.4, 3]} />
        <Material preset="absBlack" />
      </mesh>
      {pins.map((pin, i) => {
        const [px, py, pz] = place(pin, BASE + 1.2);
        const c = WIRES[(i + (5 - n)) % 5]!;
        const fx = x + (i - (n - 1) / 2) * 2.54;
        return (
          <Fragment key={i}>
            <Plug at={[px, py, pz]} color="#1b1b1d" />
            <Wire
              points={[
                [fx, 5.2, z + 24],
                [fx, 7, z + 30],
                [(fx + px) / 2, 26 + i * 0.8, (z + 24 + pz) / 2],
                [px, py + 19, pz - 1],
                [px, py + 11.5, pz],
              ]}
              radius={0.7}
              smooth
              material={{ preset: 'pvc', color: c }}
            />
          </Fragment>
        );
      })}
      <Wire
        points={[
          [x, 4, z - 22],
          [x, 3, z - 32],
          [x + 20, 2.2, z - 42],
          [x + 62, 2.2, z - 40],
        ]}
        radius={2}
        smooth
        material={{ preset: 'rubber', color: '#1c1d20' }}
      />
      <RoundedBox size={[9, 6, 12]} radius={1.6} position={[x, 4.4, z - 27]}>
        <Material preset="absBlack" />
      </RoundedBox>
    </group>
  );
}

/** SOIC-8 test clip: two sprung jaws on the chip and a ribbon to the reader. */
function Clip() {
  const [x, y, z] = place(U2, BASE);
  return (
    <group>
      <group position={[x, y, z]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[0, 0, s * 3.1]} rotation={[s * 0.1, 0, 0]}>
            <RoundedBox size={[9, 25, 3.2]} radius={0.9} position={[0, 13.4, 0]}>
              <Material color="#2456a8" roughness={0.42} />
            </RoundedBox>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} position={[(i - 1.5) * 1.27, 1, s * 0.2]}>
                <boxGeometry args={[0.45, 2.2, 0.6]} />
                <Material preset="gold" />
              </mesh>
            ))}
            {[18, 20, 22].map((h) => (
              <mesh key={h} position={[0, h, s * 1.7]}>
                <boxGeometry args={[8.4, 0.7, 0.5]} />
                <Material color="#1b4588" roughness={0.5} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 13, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.5, 1.5, 11, 28]} />
          <Material preset="steel" />
        </mesh>
        <mesh position={[0, 25, 0]}>
          <boxGeometry args={[10.5, 5, 6]} />
          <Material preset="absBlack" />
        </mesh>
      </group>
      {Array.from({ length: 8 }, (_, i) => {
        const o = (i - 3.5) * 1.27;
        return (
          <Wire
            key={i}
            points={[
              [x + o, y + 27, z],
              [x + o, y + 36, z - 4],
              [x + 12 + o, 24, z - 36],
              [x + 10 + o, 9, z - 60],
              [x + 8 + o, 6, z - 68],
            ]}
            radius={0.62}
            smooth
            material={{ preset: 'pvc', color: i === 0 ? '#c8261e' : '#b9bdc2' }}
          />
        );
      })}
      <RoundedBox size={[44, 13, 32]} radius={3} position={[x + 8, 6.6, z - 84]}>
        <Material color="#20242b" roughness={0.42} clearcoat={0.3} />
      </RoundedBox>
      <Tag
        text="LEITOR DE FLASH"
        width={36}
        height={5.5}
        position={[x + 8, 13.2, z - 84]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#eef1f4"
      />
    </group>
  );
}
