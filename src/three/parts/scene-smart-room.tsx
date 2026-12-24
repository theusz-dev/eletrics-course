/**
 * The living room of module 12, for lessons 12.3 to 12.6 and 17.7: a
 * presence sensor on the wall, its lens zones over the floor, a person who
 * walks across, the pendant lamp, the wall switch, the window with day or
 * night, and the Wi-Fi gear (router, smart relay in the wall box, phone).
 * Each lesson turns on only what it needs. The zones follow `PIR_CAMPO`
 * (src/lessons/m12/sensores.ts); a command travels along `route`.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, type Mesh } from 'three';
import { formatNumber } from '../core/format';
import { PIR_CAMPO, zonaPir } from '../../lessons/m12/sensores';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { Pendant, Plant, Rug, SideTable, Sofa } from './_scene-furniture';
import {
  Person,
  Pickable,
  PilotLed,
  Room,
  Shadowed,
  Slab,
  Sun,
  Window,
  skyColor,
} from './_scene-kit';
import WallSwitch from './wall-switch';

export interface SmartRoomProps {
  /** Lamp brightness, 0 to 1. */
  lamp?: number;
  /** 0 night to 1 full day. */
  day?: number;
  /** Person across the room, 0 to 1; negative = nobody. */
  person?: number;
  walking?: boolean;
  /** Presence sensor on the wall, with its zones over the floor. */
  sensor?: boolean;
  detecting?: boolean;
  switchOn?: boolean;
  /** Router, smart relay and phone. */
  network?: boolean;
  /** The person with the phone is out of the house. */
  phoneAway?: boolean;
  /** Leg the command is on now: `celular>roteador`, `roteador>rele`… Empty = none. */
  hop?: string;
  /** The current leg does not work. */
  broken?: boolean;
  /** Power at home. */
  power?: boolean;
}

const W = 4600;
const H = 2600;
const D = 3500;
const BACK = -D / 2;
/** The person walks from x = −1,9 m to +1,9 m, 2,1 m in front of the sensor. */
const WALK = 3800;
const WALK_Z = BACK + 2300;
const walkX = (f: number) => (f - 0.5) * WALK;
const SENSOR: Vec3 = [0, 2250, BACK + 60];

const PLACES = {
  celular: [1240, 1010, WALK_Z + 210],
  roteador: [-1480, 1010, BACK + 330],
  servidor: [-1220, 960, BACK + 330],
  internet: [-W / 2 + 120, 2150, 150],
  rele: [1780, 1240, BACK + 60],
  interruptor: [1780, 1240, BACK + 90],
  lampada: [250, 1650, -120],
} satisfies Record<string, Vec3>;
type Place = keyof typeof PLACES;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const [from, to] = String(p.hop ?? '').split('>') as [Place, Place];
  return {
    lamp: Math.min(1, Math.max(0, Number(p.lamp) || 0)),
    day: Math.min(1, Math.max(0, Number(p.day) || 0)),
    person: Number(p.person ?? -1),
    walking: p.walking === true,
    sensor: p.sensor === true,
    detecting: p.detecting === true,
    switchOn: p.switchOn === true,
    network: p.network === true,
    phoneAway: p.phoneAway === true,
    broken: p.broken === true,
    power: p.power !== false,
    hop: from in PLACES && to in PLACES ? ([from, to] as const) : null,
  };
};

export const meta: PartMeta = {
  id: 'scene-smart-room',
  label: 'Sala com automação',
  category: 'cenas',
  summary:
    'Sala com lâmpada, interruptor, janela de dia ou de noite, sensor de presença com as zonas da lente no chão e a rede Wi-Fi do relé inteligente.',
  defaults: {
    lamp: 1,
    day: 0.05,
    person: 0.38,
    walking: false,
    sensor: true,
    detecting: true,
    switchOn: false,
    network: false,
    phoneAway: false,
    hop: '',
    broken: false,
    power: true,
  },
  controls: {
    lamp: { kind: 'number', label: 'Brilho da lâmpada', min: 0, max: 1, step: 0.05 },
    day: { kind: 'number', label: 'Luz do dia', min: 0, max: 1, step: 0.05 },
    person: { kind: 'number', label: 'Pessoa (−1 = ninguém)', min: -1, max: 1, step: 0.01 },
    walking: { kind: 'toggle', label: 'Andando' },
    sensor: { kind: 'toggle', label: 'Sensor de presença' },
    detecting: { kind: 'toggle', label: 'Sensor acionado' },
    switchOn: { kind: 'toggle', label: 'Interruptor' },
    network: { kind: 'toggle', label: 'Rede Wi-Fi e celular' },
    power: { kind: 'toggle', label: 'Energia em casa' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [250, 1760, -120], text: 'Lâmpada da sala' },
      {
        at: [1780, 1240, BACK + 40],
        text: p.network ? 'Interruptor, com o relé inteligente na caixa' : 'Interruptor da parede',
      },
    ];
    if (p.sensor)
      notes.push(
        { at: SENSOR, text: 'Sensor de presença (PIR)' },
        {
          at: [walkX(0.3), 20, WALK_Z + 420],
          text: 'Zonas da lente: o sensor percebe quem passa de uma para outra',
        },
      );
    if (p.network)
      notes.push(
        { at: PLACES.roteador, text: 'Roteador Wi-Fi' },
        { at: PLACES.servidor, text: 'Servidor local' },
        ...(p.phoneAway ? [] : [{ at: PLACES.celular, text: 'Celular com o aplicativo' }]),
      );
    return notes;
  },
  describe: (props) => {
    const p = resolve(props);
    const zone = p.person >= 0 ? zonaPir(p.person) : null;
    const who =
      p.person < 0
        ? 'Ninguém na sala.'
        : `Uma pessoa ${p.walking ? 'andando' : 'parada'}${p.sensor ? (zone === null ? ', fora do campo do sensor' : `, na zona ${zone + 1} da lente`) : ''}.`;
    return `Sala ${p.day > 0.5 ? 'de dia' : 'à noite'}, com a lâmpada ${p.lamp > 0.02 ? `acesa a ${formatNumber(Math.round(p.lamp * 100))} %` : 'apagada'}. ${who}${p.sensor ? ` O sensor está ${p.detecting ? 'acionado' : 'em repouso'}.` : ''}`;
  },
  view: [0.42, 0.42, 1],
  stage: (props) => {
    const p = resolve(props);
    return {
      environment: 'interno',
      environmentIntensity: 0.1 + 0.5 * p.day + 0.14 * p.lamp,
      background: skyColor(0.06 + p.day * 0.9),
      surface: false,
      margin: 0.92,
    };
  },
  animated: (props) => resolve(props).hop !== null,
};

/** One lens zone: a thin wedge of light from the sensor to the floor. */
function Zone({ index, lit }: { index: number; lit: boolean }) {
  const geometry = useDisposable(() => {
    const step = (PIR_CAMPO.ate - PIR_CAMPO.de) / PIR_CAMPO.zonas;
    const gap = step * 0.14;
    const a = walkX(PIR_CAMPO.de + step * index + gap);
    const b = walkX(PIR_CAMPO.de + step * (index + 1) - gap);
    // Follow each ray through the walking line down to the floor and beyond.
    const far = (x: number, z: number) => x * ((z - SENSOR[2]) / (WALK_Z - SENSOR[2]));
    const z0 = WALK_Z - 700;
    const z1 = D / 2 - 60;
    const y = 17;
    const corner: Vec3[] = [
      [far(a, z0), y, z0],
      [far(b, z0), y, z0],
      [far(b, z1), y, z1],
      [far(a, z1), y, z1],
    ];
    const tri = (...v: Vec3[]) => v.flat();
    const positions = [
      ...tri(corner[0]!, corner[1]!, corner[2]!),
      ...tri(corner[0]!, corner[2]!, corner[3]!),
      ...tri(SENSOR, corner[3]!, corner[2]!),
    ];
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    return g;
  }, [index]);
  return (
    <mesh geometry={geometry} userData={{ noShadow: true }} renderOrder={2}>
      <meshBasicMaterial
        color={lit ? '#ff7a2e' : '#7cc4ff'}
        transparent
        opacity={lit ? 0.34 : 0.1}
        side={DoubleSide}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

function PirCase({ on }: { on: boolean }) {
  return (
    <group position={SENSOR} rotation={[0.3, 0, 0]}>
      <Slab
        size={[84, 124, 46]}
        position={[0, 0, -8]}
        radius={14}
        color="#f3f2ee"
        roughness={0.4}
      />
      <mesh position={[0, -10, 10]} scale={[1, 1.15, 0.7]}>
        <sphereGeometry args={[31, 36, 24]} />
        <Material color="#fafaf7" roughness={0.45} />
      </mesh>
      <PilotLed position={[0, 45, 16]} on={on} color="#ff3a20" size={8} />
    </group>
  );
}

/** Rings that travel from one device to the next, red when the leg is broken. */
function Signal({ from, to, broken }: { from: Vec3; to: Vec3; broken: boolean }) {
  const dots = useRef<(Mesh | null)[]>([]);
  const mid = useMemo<Vec3>(
    () => [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 260, (from[2] + to[2]) / 2 + 120],
    [from, to],
  );
  useFrame(({ clock }) => {
    dots.current.forEach((m, i) => {
      if (!m) return;
      const t = (clock.elapsedTime * 0.9 + i / 7) % 1;
      const k = broken ? Math.min(t, 0.55) : t;
      const u = 1 - k;
      m.position.set(
        u * u * from[0] + 2 * u * k * mid[0] + k * k * to[0],
        u * u * from[1] + 2 * u * k * mid[1] + k * k * to[1],
        u * u * from[2] + 2 * u * k * mid[2] + k * k * to[2],
      );
      const s = broken && t > 0.55 ? Math.max(0, 1 - (t - 0.55) * 4) : 1;
      m.scale.setScalar(0.5 + 0.5 * s);
      m.visible = s > 0.02;
    });
  });
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            dots.current[i] = m;
          }}
          userData={{ noShadow: true }}
        >
          <sphereGeometry args={[26, 16, 12]} />
          <meshBasicMaterial color={broken ? '#ff4530' : '#38b6ff'} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function Router({ on }: { on: boolean }) {
  return (
    <group position={[PLACES.roteador[0], 830, PLACES.roteador[2]]}>
      <Slab
        size={[210, 34, 140]}
        position={[0, 20, 0]}
        radius={12}
        color="#2a2d31"
        roughness={0.45}
      />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 84, 30, -58]} rotation={[-0.12, 0, -s * 0.16]}>
          <mesh position={[0, 90, 0]}>
            <capsuleGeometry args={[7, 170, 8, 16]} />
            <Material preset="absBlack" />
          </mesh>
        </group>
      ))}
      {[-50, -25, 0].map((x) => (
        <PilotLed key={x} position={[x, 24, 71]} on={on} color="#3de06b" size={6} />
      ))}
    </group>
  );
}

function Phone({ lit }: { lit: boolean }) {
  return (
    <group position={[0, -40, 10]} rotation={[Math.PI + 0.35, 0, 0]} scale={1.25}>
      <Slab size={[74, 152, 9]} radius={4} color="#1b1c1f" roughness={0.3} />
      <mesh position={[0, 0, 5]}>
        <planeGeometry args={[68, 144]} />
        <meshBasicMaterial color={lit ? '#ffd890' : '#9fc6ff'} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 5.6]}>
        <circleGeometry args={[19, 32]} />
        <meshBasicMaterial color={lit ? '#e07b00' : '#2a5fb5'} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function SmartRoom(props: SmartRoomProps) {
  const p = resolve(props as PartProps);
  const lit = p.power ? p.lamp : 0;
  const zone = p.person >= 0 ? zonaPir(p.person) : null;
  return (
    <Shadowed>
      <Room size={[W, H, D]} wallColor="#ece7dc" sideColor="#c8d3cf">
        <Slab size={[W + 90, 90, 420]} position={[-45, H + 45, -120]} finish="reboco" />
        <Slab size={[W + 90, 90, 90]} position={[-45, H + 45, BACK - 45]} finish="reboco" />
        <group position={[-W / 2 + 2, 1450, 150]} rotation={[0, Math.PI / 2, 0]}>
          <Window position={[0, 0, 0]} size={[1500, 1150]} day={p.day} />
        </group>
        <Rug position={[-150, 0, -250]} size={[2500, 1500]} />
        <Sofa position={[-250, 0, BACK + 560]} color="#6f8580" />
        <Plant position={[1050, 0, BACK + 330]} h={980} />
        <SideTable position={[-1490, 0, BACK + 330]} h={810} />
        <Slab
          size={[430, 560, 34]}
          position={[-900, 1720, BACK + 18]}
          radius={5}
          finish="madeira"
          color="#c59b74"
        />
        <Slab size={[370, 500, 4]} position={[-900, 1720, BACK + 37]} color="#e8dcc6" />
        <mesh position={[-900, 1760, BACK + 40]}>
          <circleGeometry args={[105, 48]} />
          <Material color="#c96f4a" roughness={0.9} />
        </mesh>

        <Pendant position={[250, H, -120]} drop={690} brightness={lit} level={2.7} />

        <Pickable id="interruptor" hit={{ at: [1780, 1240, BACK + 40], size: [300, 320, 80] }}>
          <group position={[1780, 1180, BACK + 2]}>
            <WallSwitch on={p.switchOn} />
          </group>
        </Pickable>

        {p.sensor && (
          <>
            <PirCase on={p.detecting && p.power} />
            {Array.from({ length: PIR_CAMPO.zonas }, (_, k) => (
              <Zone key={k} index={k} lit={zone === k} />
            ))}
          </>
        )}
        {p.person >= 0 && (
          <Person
            position={[walkX(p.person), 14, WALK_Z]}
            heading={Math.PI / 2}
            walked={p.person * WALK}
            stride={p.walking ? 1 : 0}
          />
        )}
        {p.network && (
          <>
            <Router on={p.power} />
            <group position={[PLACES.servidor[0] - 130, 828, PLACES.servidor[2] + 10]}>
              <Slab
                size={[96, 30, 70]}
                position={[0, 16, 60]}
                radius={7}
                color="#c7412f"
                roughness={0.4}
              />
              <PilotLed position={[34, 18, 97]} on={p.power} color="#3de06b" size={5} />
            </group>
            {!p.phoneAway && (
              <Person
                position={[1240, 14, WALK_Z - 60]}
                heading={0.15}
                reach={0.62}
                shirt="#b5573d"
                trousers="#3c4654"
                holding={<Phone lit={lit > 0.02} />}
              />
            )}
          </>
        )}
        {p.hop && <Signal from={PLACES[p.hop[0]]} to={PLACES[p.hop[1]]} broken={p.broken} />}
      </Room>
      <Sun
        from={[-900, 5200, 5200]}
        target={[0, 700, 0]}
        radius={3900}
        intensity={0.25 + 2 * p.day}
        color={p.day > 0.4 ? '#fff0d8' : '#8fabe6'}
      />
    </Shadowed>
  );
}
