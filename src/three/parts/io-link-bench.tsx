/**
 * The IO-Link port of lesson 50.7: a four-port IP67 master, one M12 cable and
 * a laser distance sensor looking along a small conveyor at a carton. A ruler
 * on the conveyor is measured from the sensor's face, and the green pointer on
 * it is the switch point stored in the sensor. Generic devices.
 * Millimetres; the table is y = 0, the sensor looks to +X, front towards +Z.
 */
import { DoubleSide } from 'three';
import { Anchor } from '../core/view';
import { emission, GLOW, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { mergeAll } from './_em-geometry';
import { Display, RoundedBox } from './_lesson-scene-kit';
import { moulded, Print, rodZ, slab } from './_panel-kit';

type Port = 'vazia' | 'operando' | 'erro';

export interface IoLinkBenchProps {
  /** State of port 1 of the master. */
  port?: Port;
  /** Switch point stored in the sensor, mm. */
  point?: number;
  /** Distance from the sensor to the carton, mm. */
  distance?: number;
  /** A sensor of another model (different body colour). */
  other?: boolean;
}

const BELT = { x0: -6, x1: 318, z: 42, top: 62 };
const BEAM_Y = BELT.top + 34;
const MASTER: Vec3 = [-150, 104, -34];
const PORTS: [number, number][] = [
  [-15, 44],
  [15, 44],
  [-15, 4],
  [15, 4],
];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const port: Port = p.port === 'vazia' || p.port === 'erro' ? p.port : 'operando';
  const point = Math.min(300, Math.max(30, Number(p.point) || 100));
  const distance = Math.min(240, Math.max(40, Number(p.distance) || 142));
  return {
    port,
    point,
    distance,
    other: p.other === true,
    output: port === 'operando' && distance <= point,
  };
};

export const meta: PartMeta = {
  id: 'io-link-bench',
  label: 'Mestre IO-Link e sensor de distância',
  category: 'cenas',
  summary:
    'Um mestre IO-Link de quatro portas, um cabo M12 e um sensor a laser que mede a distância até uma caixa numa esteira com régua.',
  defaults: { port: 'operando', point: 150, distance: 142, other: false },
  controls: {
    port: {
      kind: 'select',
      label: 'Porta 1',
      options: [
        { value: 'operando', label: 'Operando' },
        { value: 'vazia', label: 'Sem sensor' },
        { value: 'erro', label: 'Erro de validação' },
      ],
    },
    point: {
      kind: 'number',
      label: 'Ponto de comutação',
      min: 30,
      max: 300,
      step: 10,
      unit: 'mm',
    },
    distance: {
      kind: 'number',
      label: 'Distância da caixa',
      min: 40,
      max: 240,
      step: 2,
      unit: 'mm',
    },
    other: { kind: 'toggle', label: 'Sensor de outro modelo' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const n = (anchor: string, text: string): PartAnnotation => ({ at: [0, 0, 0], anchor, text });
    return [
      n('io-master', 'Mestre IO-Link: quatro portas M12 para sensores'),
      n('io-cable', 'Cabo comum de três fios: 24 V, 0 V e C/Q'),
      ...(p.port === 'vazia'
        ? []
        : [
            n('io-sensor', 'Sensor a laser: mede a distância'),
            n('io-point', `Ponto de comutação: ${p.point} mm`),
          ]),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    if (p.port === 'vazia')
      return 'Um mestre IO-Link com a porta 1 vazia. O suporte do sensor, ao lado da esteira, está sem sensor.';
    return [
      `Um sensor de distância ligado à porta 1 de um mestre IO-Link aponta para uma caixa a ${p.distance} mm.`,
      p.port === 'erro'
        ? 'A porta está em erro: o sensor é de outro modelo.'
        : `O ponto de comutação está em ${p.point} mm e a saída está ${p.output ? 'ligada' : 'desligada'}.`,
    ].join(' ');
  },
  view: [0.16, 0.34, 1],
  stage: { margin: 0.95 },
};

export default function IoLinkBench(props: IoLinkBenchProps) {
  const p = resolve(props as PartProps);
  const has = p.port !== 'vazia';
  return (
    <group position={[-70, 0, 0]}>
      <Conveyor point={has ? p.point : null} />
      <Carton x={p.distance} />
      <Bracket />
      <Master port={p.port} output={p.output} />
      {has && <Sensor {...p} />}
      <Cable plugged={has} />
      {p.port === 'operando' && <Beam distance={p.distance} />}
    </group>
  );
}

/** Small belt conveyor with aluminium side profiles and a ruler on the front one. */
function Conveyor({ point }: { point: number | null }) {
  const { x0, x1, z, top } = BELT;
  const len = x1 - x0;
  const frame = useDisposable(
    () =>
      mergeAll([
        ...[-1, 1].flatMap((s) => {
          const c = s * (z + 5);
          return [
            moulded(x0, x1, top - 26, top + 1, c - 5, c + 5, 0.8),
            ...[x0 + 34, x1 - 34].flatMap((x) => [
              moulded(x - 9, x + 9, 4, top - 24, c - 7, c + 7, 0.6),
              moulded(x - 15, x + 15, 0, 5, c - 11, c + 11, 0.8),
            ]),
          ];
        }),
        ...[x0 + 34, x1 - 34].map((x) => slab(x - 5, x + 5, 22, 32, -z, z)),
      ]),
    [],
  );
  const slots = useDisposable(
    () => mergeAll([top - 20, top - 10].map((y) => slab(x0, x1, y - 1, y + 1, z + 9.9, z + 10.12))),
    [],
  );
  const axles = useDisposable(
    () => mergeAll([x0 + 12, x1 - 12].map((x) => rodZ(4, x, top - 12, -z - 13, -z - 9))),
    [],
  );
  const ticks = Array.from({ length: 31 }, (_, i) => i * 10);
  const scale = useDisposable(
    () =>
      mergeAll(
        ticks.map((t) =>
          slab(t - 0.45, t + 0.45, top - 2 - (t % 50 ? 4 : 7), top - 2, z + 10.3, z + 10.5),
        ),
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={frame}>
        <Material color="#c3c8cc" metalness={0.75} roughness={0.42} />
      </mesh>
      <mesh geometry={slots}>
        <Material color="#4a5056" roughness={0.7} />
      </mesh>
      <mesh geometry={axles}>
        <Material preset="nickel" grain={0} />
      </mesh>
      <RoundedBox
        size={[len - 2, 21, z * 2 - 1]}
        radius={10}
        position={[(x0 + x1) / 2, top - 11, 0]}
      >
        <Material color="#2f5f52" roughness={0.72} />
      </RoundedBox>
      <mesh position={[150, top - 8.5, z + 10.2]}>
        <planeGeometry args={[312, 15]} />
        <Material color="#f2d25c" roughness={0.6} />
      </mesh>
      <mesh geometry={scale}>
        <Material color="#1e2226" roughness={0.7} />
      </mesh>
      <Print
        name="regua-io"
        labels={ticks
          .filter((t) => t % 50 === 0)
          .map((t) => ({
            text: String(t),
            at: [t, top - 12.5, z + 10.6] as Vec3,
            w: 16,
            h: 6,
            color: '#1e2226',
            weight: 700,
          }))}
      />
      {point !== null && (
        <group position={[point, top, z + 10.6]}>
          <mesh position={[0, 7, 0]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[6, 13, 3]} />
            <Material color="#23a65c" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.2, -z - 10.6]}>
            <boxGeometry args={[1.6, 0.4, z * 2]} />
            <Material color="#37d67a" roughness={0.6} />
          </mesh>
          <Anchor name="io-point" position={[0, 14, 0]} />
        </group>
      )}
    </group>
  );
}

function Carton({ x }: { x: number }) {
  const S: Vec3 = [62, 66, 58];
  return (
    <group position={[x + S[0] / 2, BELT.top + S[1] / 2, 0]}>
      <RoundedBox size={S} radius={1.2}>
        <Material color="#b98a57" roughness={0.9} />
      </RoundedBox>
      <mesh position={[0, S[1] / 2 + 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[S[0], 13]} />
        <Material color="#d8b784" roughness={0.35} />
      </mesh>
      <mesh position={[0, S[1] / 2 + 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[S[0], 0.5]} />
        <Material color="#6e4f2d" roughness={0.9} />
      </mesh>
      <mesh position={[6, -4, S[2] / 2 + 0.1]}>
        <planeGeometry args={[38, 26]} />
        <Material color="#f4f2ec" roughness={0.7} />
      </mesh>
      <Print
        name="caixa-io"
        labels={[
          { text: 'LOTE 0417', at: [6, 2, S[2] / 2 + 0.25], w: 32, h: 7, color: '#24282c' },
          { text: '12 UNIDADES', at: [6, -9, S[2] / 2 + 0.25], w: 32, h: 5.5, color: '#24282c' },
        ]}
      />
    </group>
  );
}

/** Bent steel bracket that holds the sensor in front of the belt. */
function Bracket() {
  const g = useDisposable(
    () =>
      mergeAll([
        moulded(-42, 2, 0, 4, -24, 24, 0.6),
        moulded(-36, -4, 3, BEAM_Y + 24, -15.5, -12.5, 0.6),
      ]),
    [],
  );
  const bolts = useDisposable(
    () => mergeAll([-30, -10].map((x) => rodZ(3, x, BEAM_Y - 34, -12.6, -9.6, 6))),
    [],
  );
  return (
    <group>
      <mesh geometry={g}>
        <Material color="#aeb4b9" metalness={0.85} roughness={0.4} />
      </mesh>
      <mesh geometry={bolts}>
        <Material preset="nickel" grain={0} />
      </mesh>
    </group>
  );
}

/** Laser sensor: body, glass window on the +X face, display and two LEDs. */
function Sensor({ distance, point, other, port, output }: ReturnType<typeof resolve>) {
  const body = useDisposable(() => moulded(-40, 0, -23, 23, -12, 12, 2.2), []);
  const ok = port === 'operando';
  const lamps = [
    { x: -31, on: true, color: ok ? '#46e07a' : '#ff3b30' },
    { x: -9, on: output, color: '#ffb028' },
  ];
  return (
    <group position={[0, BEAM_Y, 0]}>
      <mesh geometry={body}>
        <Material preset="absDark" color={other ? '#7a2f2a' : '#24508f'} roughness={0.45} />
      </mesh>
      <RoundedBox size={[1.2, 34, 18]} radius={0.5} position={[0.3, 0, 0]}>
        <Material color="#180c10" roughness={0.05} metalness={0.2} grain={0} />
      </RoundedBox>
      {[9, -8].map((y, i) => (
        <mesh key={y} position={[0.95, y, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[i ? 6 : 3, 32]} />
          <Material color={i ? '#5a2630' : '#8d1f2a'} roughness={0.06} metalness={0.35} grain={0} />
        </mesh>
      ))}
      <Display
        text={ok ? `${distance} mm` : 'ERRO'}
        width={30}
        height={12}
        position={[-20, 7, 12.15]}
        color={ok ? '#ffd76a' : '#ff8a80'}
      />
      <Print
        name={`sensor-io-${other}`}
        labels={[
          { text: `SP1 ${point}`, at: [-20, -4.5, 12.1], w: 28, h: 5.5, color: '#f0f3f6' },
          { text: 'COM', at: [-31, -18.6, 12.1], w: 12, h: 3.6, color: '#f0f3f6' },
          { text: 'SAÍDA', at: [-9, -18.6, 12.1], w: 14, h: 3.6, color: '#f0f3f6' },
        ]}
      />
      {lamps.map((l) => (
        <group key={l.x} position={[l.x, -12.6, 12.15]}>
          <mesh>
            <circleGeometry args={[2, 24]} />
            <Material
              color={l.on ? l.color : '#39413d'}
              {...(l.on ? emission(l.color, 0.15, GLOW) : {})}
            />
          </mesh>
          {l.on && <GlowSprite color={l.color} intensity={1} size={17} position={[0, 0, 1]} />}
        </group>
      ))}
      <M12 at={[-30, -23, 0]} />
      <Anchor name="io-sensor" position={[-20, 24, 6]} />
    </group>
  );
}

/** Threaded M12 stub, pointing down. */
function M12({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <mesh position={[0, -4, 0]}>
        <cylinderGeometry args={[6, 6, 9, 32]} />
        <Material preset="nickel" grain={0} />
      </mesh>
    </group>
  );
}

/** Knurled nut and moulded grip of an M12 cable connector, cable towards −Y. */
function M12Plug() {
  const nut = useDisposable(
    () =>
      mergeAll(
        Array.from({ length: 20 }, (_, i) => {
          const a = (i / 20) * Math.PI * 2;
          return rodZ(0.85, Math.cos(a) * 7, Math.sin(a) * 7, -5.5, 5.5, 6);
        }),
      ),
    [],
  );
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[7, 7, 12, 40]} />
        <Material preset="nickel" grain={0} />
      </mesh>
      <mesh geometry={nut} rotation={[Math.PI / 2, 0, 0]}>
        <Material preset="nickel" grain={0} />
      </mesh>
      <mesh position={[0, -17, 0]}>
        <cylinderGeometry args={[6.2, 4.2, 23, 32]} />
        <Material preset="absBlack" />
      </mesh>
      {[-12, -16, -20, -24].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[6.1 - (-y - 8) * 0.085, 0.55, 8, 32]} />
          <Material preset="absBlack" />
        </mesh>
      ))}
    </group>
  );
}

function Master({ port, output }: { port: Port; output: boolean }) {
  const W = 66;
  const H = 168;
  const D = 30;
  const body = useDisposable(
    () =>
      mergeAll([
        moulded(-W / 2, W / 2, -H / 2, H / 2, 0, D, 3),
        ...PORTS.map(([x, y]) => rodZ(11, x, y, D - 1, D + 2, 40)),
        ...[-20, 20].map((x) => rodZ(9, x, -62, D - 1, D + 2, 40)),
      ]),
    [],
  );
  const shells = useDisposable(
    () =>
      mergeAll([
        ...PORTS.map(([x, y]) => rodZ(7.6, x, y, D, D + 5, 32)),
        ...[-20, 20].map((x) => rodZ(6.6, x, -62, D, D + 5, 32)),
      ]),
    [],
  );
  const inserts = useDisposable(
    () =>
      mergeAll([
        ...PORTS.slice(1).map(([x, y]) => rodZ(5.6, x, y, D + 4, D + 5.15, 32)),
        ...[-20, 20].map((x) => rodZ(4.8, x, -62, D + 4, D + 5.15, 32)),
        ...(port === 'vazia' ? [rodZ(5.6, PORTS[0]![0], PORTS[0]![1], D + 4, D + 5.15, 32)] : []),
      ]),
    [port],
  );
  const pins = useDisposable(
    () =>
      mergeAll(
        PORTS.flatMap(([x, y], i) =>
          i === 0 && port !== 'vazia'
            ? []
            : [
                [-2.2, 2.2],
                [2.2, 2.2],
                [-2.2, -2.2],
                [2.2, -2.2],
                [0, 0],
              ].map(([a, b]) => rodZ(0.6, x + a!, y + b!, D + 5, D + 5.4, 10)),
        ),
      ),
    [port],
  );
  const lamps = PORTS.flatMap(([x, y], i) => {
    const on = i === 0 && port !== 'vazia';
    return [
      { x: x - 5, y: y + 17, color: !on ? null : port === 'erro' ? '#ff3b30' : '#46e07a' },
      { x: x + 5, y: y + 17, color: on && output ? '#ffb028' : null },
    ];
  });
  const at = (x: number, y: number): Vec3 => [x, y, D + 0.1];
  return (
    <group position={MASTER}>
      <RoundedBox size={[104, 200, 3]} radius={1} position={[0, -3, -1.5]}>
        <Material color="#c9ccc9" roughness={0.5} metalness={0.15} />
      </RoundedBox>
      <RoundedBox size={[120, 6, 74]} radius={1.5} position={[0, -101, 18]}>
        <Material preset="absDark" />
      </RoundedBox>
      <mesh geometry={body}>
        <Material preset="absDark" color="#3b4148" roughness={0.5} />
      </mesh>
      <mesh geometry={shells}>
        <Material preset="nickel" grain={0} />
      </mesh>
      <mesh geometry={inserts}>
        <Material preset="absBlack" />
      </mesh>
      <mesh geometry={pins}>
        <Material preset="gold" />
      </mesh>
      <Print
        name="mestre-io"
        labels={[
          { text: 'MESTRE IO-LINK', at: at(0, 76), w: 54, h: 6.5, color: '#f0f3f6', weight: 800 },
          ...PORTS.map(([x, y], i) => ({
            text: `X${i + 1}`,
            at: at(x, y - 15),
            w: 12,
            h: 5.5,
            color: '#f0f3f6',
            weight: 700,
          })),
          { text: 'REDE', at: at(-20, -46), w: 18, h: 4.6, color: '#f0f3f6' },
          { text: '24 V', at: at(20, -46), w: 18, h: 4.6, color: '#f0f3f6' },
        ]}
      />
      {lamps.map((l) => (
        <group key={`${l.x},${l.y}`} position={[l.x, l.y, D + 0.2]}>
          <mesh>
            <circleGeometry args={[1.7, 24]} />
            <Material
              color={l.color ?? '#596068'}
              {...(l.color ? emission(l.color, 0.15, GLOW) : {})}
              side={DoubleSide}
            />
          </mesh>
          {l.color && <GlowSprite color={l.color} intensity={1} size={15} position={[0, 0, 1]} />}
        </group>
      ))}
      <Anchor name="io-master" position={[0, 84, D]} />
    </group>
  );
}

/** The cable: from port X1 to the sensor, or left on the table when unplugged. */
function Cable({ plugged }: { plugged: boolean }) {
  const px = MASTER[0] + PORTS[0]![0];
  const py = MASTER[1] + PORTS[0]![1];
  const pz = MASTER[2] + 30;
  if (!plugged)
    return (
      <group>
        <group position={[-78, 7.5, 52]} rotation={[0, 0.35, -Math.PI / 2]}>
          <M12Plug />
        </group>
        <Wire
          points={[
            [-104, 7.5, 42.5],
            [-122, 4, 40],
            [-168, 3, 62],
            [-222, 3, 58],
          ]}
          radius={2.6}
          smooth
          material={{ preset: 'rubber' }}
        />
        <Anchor name="io-cable" position={[-140, 8, 52]} />
      </group>
    );
  return (
    <group>
      <group position={[px, py, pz + 9]} rotation={[-Math.PI / 2, 0, 0]}>
        <M12Plug />
      </group>
      <group position={[-30, BEAM_Y - 32, 0]}>
        <M12Plug />
      </group>
      <Wire
        points={[
          [px, py, pz + 36],
          [px + 2, py - 6, pz + 52],
          [px + 12, py - 50, pz + 66],
          [px + 44, 34, pz + 62],
          [-84, 12, 44],
          [-52, 8, 26],
          [-34, 18, 6],
          [-30, BEAM_Y - 60, 0],
        ]}
        radius={2.6}
        smooth
        material={{ preset: 'rubber' }}
      />
      <Anchor name="io-cable" position={[px + 44, 36, pz + 64]} />
    </group>
  );
}

/** The laser: a faint line and a bright spot on the carton. */
function Beam({ distance }: { distance: number }) {
  const y = BEAM_Y + 9;
  const drop = -5;
  return (
    <group>
      <mesh
        position={[distance / 2, y + drop / 2, 0]}
        rotation={[0, 0, Math.PI / 2 + Math.atan2(drop, distance)]}
      >
        <cylinderGeometry args={[0.55, 0.55, distance, 12]} />
        <meshBasicMaterial color="#ff3b30" transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <mesh position={[distance - 0.4, y + drop, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <circleGeometry args={[2.4, 24]} />
        <meshBasicMaterial color="#ff6a5e" side={DoubleSide} />
      </mesh>
      <GlowSprite
        color="#ff3b30"
        intensity={1.2}
        size={26}
        position={[distance - 2, y + drop, 0]}
      />
    </group>
  );
}
