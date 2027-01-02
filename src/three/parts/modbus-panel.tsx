/**
 * The control panel of module 50: a PLC and four field devices on the same
 * TH35 DIN rail, daisy-chained by one RS-485 twisted pair, with a 120 Ω
 * resistor in the terminals at the two ends of the line. The devices are
 * generic 45 mm modules: power and bus LEDs, and a small display.
 * Mounted upright: Y up, front towards +Z.
 */
import { useMemo } from 'react';
import { CatmullRomCurve3, Shape, Vector3 } from 'three';
import { Anchor } from '../core/view';
import { emission, GLOW, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { extrudeAlongX, mergeAll } from './_em-geometry';
import { Display, RoundedBox } from './_lesson-scene-kit';
import { moulded, Print, rodZ, slab, terminalScrew, wellPlate } from './_panel-kit';
import Plc from './plc';
import Resistor from './resistor';

export type Terminators = 'nenhum' | 'fim' | 'pontas' | 'todos';

const TERMINATORS: Record<Terminators, string> = {
  nenhum: 'A linha está sem resistores.',
  fim: 'Há um resistor de 120 ohms só no último aparelho.',
  pontas: 'Há um resistor de 120 ohms em cada ponta.',
  todos: 'Há um resistor de 120 ohms em todos os aparelhos.',
};

export interface ModbusPanelProps {
  /** One digit per device: 1 = answering, 0 = off, 2 = fault. */
  devices?: string;
  /** Device being polled now, 1 to 4; 0 = none. */
  active?: number;
  /** Text on the transmitter's display. */
  text?: string;
  /** Where the 120 Ω resistors are. */
  terminators?: Terminators;
  running?: boolean;
}

const PLATE = { w: 400, h: 232, t: 2 };
const CY = PLATE.h / 2 + 8;
const PLC_X = -128;
const STEP = 58;
const FIRST = -28;
const MOD = { w: 45, h: 90, d: 52 };
const X = [0, 1, 2, 3].map((i) => FIRST + i * STEP);
const RAIL_Z = 7.5;
const TERM_Z = 38;
/** Terminals of a module along X: 24 V and 0 V on top; A, B and GND below. */
const WELLS = [-14, 0, 14];

const DEVICES = [
  { name: 'TRANSMISSOR', sub: 'TEMPERATURA · END. 1', color: '#d9d6cd' },
  { name: 'MEDIDOR', sub: 'ENERGIA · END. 2', color: '#d9d6cd' },
  { name: 'INVERSOR', sub: 'INTERFACE · END. 3', color: '#4b5056' },
  { name: 'REMOTA', sub: 'ENTRADAS · END. 4', color: '#3f6f5c' },
];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const d = String(p.devices ?? '1111').padEnd(4, '1');
  return {
    state: [0, 1, 2, 3].map((i) => (d[i] === '0' ? 'off' : d[i] === '2' ? 'fault' : 'ok')),
    active: Number(p.active) || 0,
    text: String(p.text ?? ''),
    terminators: (String(p.terminators) in TERMINATORS ? p.terminators : 'pontas') as Terminators,
    running: p.running !== false,
  };
};

export const meta: PartMeta = {
  id: 'modbus-panel',
  label: 'Painel com CLP e rede RS-485',
  category: 'cenas',
  summary:
    'Um CLP e quatro aparelhos no mesmo trilho DIN, ligados em linha por um par trançado, com um resistor de 120 Ω em cada ponta.',
  defaults: { devices: '1111', active: 1, text: '23,1 °C', terminators: 'pontas', running: true },
  controls: {
    active: { kind: 'number', label: 'Aparelho consultado', min: 0, max: 4, step: 1 },
    terminators: {
      kind: 'select',
      label: 'Resistores de 120 Ω',
      options: [
        { value: 'pontas', label: 'Nas duas pontas' },
        { value: 'fim', label: 'Só no último' },
        { value: 'todos', label: 'Em todos' },
        { value: 'nenhum', label: 'Nenhum' },
      ],
    },
    running: { kind: 'toggle', label: 'CLP em RUN' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const n = (anchor: string, text: string): PartAnnotation => ({ at: [0, 0, 0], anchor, text });
    return [
      n('mp-plc', 'CLP: o mestre, que pergunta a um aparelho por vez'),
      n('mp-dev', 'Transmissor de temperatura: o escravo de endereço 1'),
      n('mp-pair', 'Par trançado, de aparelho em aparelho, sem derivações longas'),
      ...(p.terminators === 'nenhum' ? [] : [n('mp-rt', 'Resistor de 120 Ω na ponta da linha')]),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    const off = DEVICES.filter((_, i) => p.state[i] === 'off').map((d) => d.name.toLowerCase());
    const bad = DEVICES.filter((_, i) => p.state[i] === 'fault').map((d) => d.name.toLowerCase());
    return [
      'Painel com um CLP e quatro aparelhos no mesmo trilho: transmissor de temperatura, medidor de energia, interface do inversor e remota de entradas. Um par trançado liga todos em linha.',
      TERMINATORS[p.terminators],
      p.active ? `O CLP está perguntando ao aparelho ${p.active}.` : '',
      off.length ? `Desligado: ${off.join(', ')}.` : '',
      bad.length ? `Com falha: ${bad.join(', ')}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.14, 0.16, 1],
  stage: { margin: 1.02 },
};

export default function ModbusPanel(props: ModbusPanelProps) {
  const p = resolve(props as PartProps);
  return (
    <group position={[0, CY, 0]}>
      <Plate />
      <group position={[PLC_X, -45, RAIL_Z - 7]}>
        <Plc running={p.running} inputs={5} outputs={1} />
        <Anchor name="mp-plc" position={[0, 62, 60]} />
      </group>
      {DEVICES.map((d, i) => (
        <group key={d.name} position={[X[i]!, 0, RAIL_Z - 7]}>
          <FieldModule
            index={i}
            state={p.state[i]!}
            busy={p.active === i + 1}
            text={i === 0 ? p.text : undefined}
          />
          {i === 0 && <Anchor name="mp-dev" position={[0, 16, MOD.d + 2]} />}
        </group>
      ))}
      <Bus terminators={p.terminators} />
      <Supply />
    </group>
  );
}

/** Painted mounting plate, DIN rail, end stops and the two slotted ducts. */
function Plate() {
  const rail = useDisposable(() => {
    // TH35-7,5 top-hat profile, drawn on ZY and run along X.
    const s = new Shape();
    const t = 1;
    (
      [
        [0, -12.5],
        [0, 12.5],
        [RAIL_Z - t, 12.5],
        [RAIL_Z - t, 17.5],
        [RAIL_Z, 17.5],
        [RAIL_Z, 12.5 - t],
        [t, 12.5 - t],
        [t, -12.5 + t],
        [RAIL_Z, -12.5 + t],
        [RAIL_Z, -17.5],
        [RAIL_Z - t, -17.5],
        [RAIL_Z - t, -12.5],
      ] as const
    ).forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
    s.closePath();
    return extrudeAlongX(s, PLATE.w - 24);
  }, []);
  const ducts = useDisposable(
    () =>
      mergeAll(
        [-1, 1].flatMap((side) => {
          const y = side * 92;
          const fingers = Array.from({ length: 47 }, (_, i) => -184 + i * 8);
          return [
            slab(-188, 188, y - 15, y + 15, 0, 2),
            moulded(-188, 188, y - 15.6, y + 15.6, 38, 41, 0.8),
            ...fingers.flatMap((x) => [
              slab(x - 2.4, x + 2.4, y - 15, y - 13.4, 2, 38),
              slab(x - 2.4, x + 2.4, y + 13.4, y + 15, 2, 38),
            ]),
          ];
        }),
      ),
    [],
  );
  const stops = useDisposable(
    () =>
      mergeAll(
        [PLC_X - 62, X[3]! + 31].map((x) => moulded(x - 4, x + 4, -24, 24, RAIL_Z - 1, 32, 0.8)),
      ),
    [],
  );
  return (
    <group>
      <RoundedBox size={[PLATE.w, PLATE.h, PLATE.t]} radius={0.8} position={[0, 0, -PLATE.t / 2]}>
        <Material color="#c9ccc9" roughness={0.55} metalness={0.1} />
      </RoundedBox>
      <RoundedBox size={[PLATE.w + 10, 8, 70]} radius={1.5} position={[0, -CY + 4, 8]}>
        <Material preset="absDark" />
      </RoundedBox>
      <mesh geometry={rail}>
        <Material color="#c8ccd0" metalness={0.85} roughness={0.38} grain={0} />
      </mesh>
      <mesh geometry={ducts}>
        <Material preset="absGray" color="#a9adb0" />
      </mesh>
      <mesh geometry={stops}>
        <Material preset="absGray" color="#7f868c" />
      </mesh>
    </group>
  );
}

function FieldModule({
  index,
  state,
  busy,
  text,
}: {
  index: number;
  state: string;
  busy: boolean;
  text?: string;
}) {
  const d = DEVICES[index]!;
  const { w, h, d: D } = MOD;
  const dark = index >= 2;
  const body = useDisposable(
    () =>
      mergeAll([
        moulded(-w / 2, w / 2, -h / 2, h / 2, 0, 30, 1),
        moulded(-w / 2, w / 2, -27, 27, 29, D, 1.2),
        ...[-1, 1].map((s) =>
          wellPlate(
            -w / 2,
            w / 2,
            s > 0 ? 27 : -h / 2,
            s > 0 ? h / 2 : -27,
            30,
            TERM_Z,
            WELLS.map((x) => ({ x, y: s * 35, r: 4 })),
          ),
        ),
      ]),
    [index],
  );
  const screws = useDisposable(
    () => mergeAll([-1, 1].flatMap((s) => WELLS.flatMap((x) => terminalScrew(x, s * 35, 32, 3.2)))),
    [],
  );
  const leds = useDisposable(
    () => mergeAll([-13, 0, 13].map((x) => rodZ(1.5, x, -15, D - 0.5, D + 0.7))),
    [],
  );
  const ink = dark ? '#eef1f3' : '#2a2e33';
  const lamps = [
    { x: -13, on: state !== 'off', color: '#46e07a' },
    { x: 0, on: busy && state !== 'off', color: '#ffb028' },
    { x: 13, on: state === 'fault', color: '#ff3b30' },
  ];
  return (
    <group>
      <mesh geometry={body}>
        <Material preset="absGray" color={d.color} roughness={0.52} />
      </mesh>
      <mesh geometry={screws}>
        <Material preset="nickel" grain={0} />
      </mesh>
      <mesh geometry={leds}>
        <Material color="#39413d" roughness={0.3} />
      </mesh>
      {lamps.map(
        (l) =>
          l.on && (
            <group key={l.x} position={[l.x, -15, D + 0.72]}>
              <mesh>
                <circleGeometry args={[1.45, 24]} />
                <Material color={l.color} {...emission(l.color, 0.15, GLOW)} />
              </mesh>
              <GlowSprite color={l.color} intensity={1} size={15} position={[0, 0, 1]} />
            </group>
          ),
      )}
      {text !== undefined ? (
        <Display
          text={state === 'off' ? ' ' : text || ' '}
          width={34}
          height={12}
          position={[0, 1, D + 0.15]}
          color="#7fe0ff"
        />
      ) : (
        <Display
          text={state === 'off' ? ' ' : ['', '1,284 kW', '42,0 Hz', '1011 0110'][index]!}
          width={34}
          height={12}
          position={[0, 1, D + 0.15]}
          color={index === 1 ? '#b9f59a' : '#ffcf7a'}
        />
      )}
      <Print
        name={`modulo-${index}`}
        labels={[
          { text: d.name, at: [0, 20, D + 0.05], w: 38, h: 5.4, color: ink, weight: 800 },
          { text: d.sub, at: [0, 13.5, D + 0.05], w: 38, h: 3.4, color: ink, weight: 500 },
          ...['PWR', 'BUS', 'FALHA'].map((t, i) => ({
            text: t,
            at: [-13 + i * 13, -20.5, D + 0.05] as Vec3,
            w: 11,
            h: 3.2,
            color: ink,
          })),
          ...['24V', '0V', 'PE'].map((t, i) => ({
            text: t,
            at: [WELLS[i]!, 42.3, TERM_Z + 0.05] as Vec3,
            w: 9,
            h: 3.2,
            color: ink,
          })),
          ...['A', 'B', 'GND'].map((t, i) => ({
            text: t,
            at: [WELLS[i]!, -42.3, TERM_Z + 0.05] as Vec3,
            w: 9,
            h: 3.2,
            color: ink,
          })),
        ]}
      />
    </group>
  );
}

const PAIR_R = 1.1;
const entry = (x: number, k: 0 | 1): Vec3 => [x + WELLS[k]!, -44, 31];
/** Where the pair leaves the plug in the PLC's port. */
const PORT: Vec3 = [PLC_X + 41.5, -12, RAIL_Z + 52];
const PLC_PORT: Vec3[] = [-3.2, 3.2].map((x) => [PORT[0] + x, PORT[1] - 9, PORT[2] + 8]);

/** The twisted pair, looping from one device to the next above the lower duct. */
function Bus({ terminators }: { terminators: Terminators }) {
  const wires = useMemo(() => {
    const ports = [PLC_PORT, ...X.map((x) => [entry(x, 0), entry(x, 1)])];
    return ports.slice(1).flatMap((to, i) => {
      const from = ports[i]!;
      const x0 = (from[0]![0] + from[1]![0]) / 2 + 9;
      const x1 = (to[0]![0] + to[1]![0]) / 2 - 9;
      const n = Math.max(10, Math.round((x1 - x0) / 1.5));
      return ([0, 1] as const).map((k) => {
        const points: Vec3[] = [
          from[k]!,
          i ? [from[k]![0], -52, 33] : [from[k]![0], -34, PORT[2] + 9],
          ...(i ? [] : [[from[k]![0], -50, 54] as Vec3]),
          ...Array.from({ length: n + 1 }, (_, j): Vec3 => {
            const t = j / n;
            const a = ((x1 - x0) * t * Math.PI * 2) / 11 + k * Math.PI;
            return [
              x0 + (x1 - x0) * t,
              -61 - Math.sin(t * Math.PI) * 5 + Math.cos(a) * PAIR_R,
              (i ? 41 : 49 - 8 * t) + Math.sin(a) * PAIR_R,
            ];
          }),
          [to[k]![0], -52, 33],
          to[k]!,
        ];
        const curve = new CatmullRomCurve3(
          points.map((v) => new Vector3(...v)),
          false,
          'centripetal',
        );
        return {
          key: `${i}-${k}`,
          color: k ? '#e9e6dc' : '#2c7fd0',
          points: curve.getPoints(points.length * 2).map((v): Vec3 => [v.x, v.y, v.z]),
        };
      });
    });
  }, []);
  const master: Vec3 = [PORT[0], PORT[1] - 15, PORT[2] + 13];
  const device = (i: number): Vec3 => [(entry(X[i]!, 0)[0] + entry(X[i]!, 1)[0]) / 2, -49.5, 39];
  const ends = {
    nenhum: [],
    fim: [device(3)],
    pontas: [master, device(3)],
    todos: [master, device(0), device(1), device(2), device(3)],
  }[terminators];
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
      <Anchor name="mp-pair" position={[X[1]! - STEP / 2 - 6, -64, 44]} />
      <RoundedBox size={[15, 17, 13]} radius={1.4} position={[PORT[0], PORT[1], PORT[2] + 7]}>
        <Material preset="pbtGreen" />
      </RoundedBox>
      {ends.map((at) => (
        <group key={at[0]} position={at} rotation={[Math.PI, 0, 0]} scale={1.05}>
          <Resistor ohms={120} tolerance={1} leads="dobrados" leadDrop={5} />
        </group>
      ))}
      <Anchor name="mp-rt" position={[X[3]! - 7, -52, 43]} />
    </group>
  );
}

/** 24 V supply wires, from each device up into the duct. */
function Supply() {
  return (
    <group>
      {[PLC_X - 31, ...X].flatMap((x, i) =>
        [0, 1].map((k) => {
          const px = i ? x + WELLS[k]! : x - 12 + k * 10;
          return (
            <Wire
              key={`${i}-${k}`}
              points={[
                [px, 42, 32],
                [px, 54, 34],
                [px + 1, 66, 28],
                [px + 1, 84, 22],
              ]}
              radius={1.15}
              smooth
              material={{ preset: 'pvc', color: k ? '#1f4fa0' : '#b8281f' }}
            />
          );
        }),
      )}
    </group>
  );
}
