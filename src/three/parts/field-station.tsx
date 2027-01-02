/**
 * Agricultural LoRaWAN station (module 49) with the ground cut open: the
 * weatherproof box on its pole with the board and two AA cells behind a clear
 * lid, the fibreglass antenna, the tipping-bucket rain gauge, and the
 * capacitive soil probe buried where the roots are. The radio waves are a
 * drawing of the transmission, not something the eye would see.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  Color,
  DoubleSide,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshStandardMaterial,
  Object3D,
} from 'three';
import { useNextFrame } from '../core/pace';
import { Anchor } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { useCanvasTexture } from '../materials/textures';
import type { PcbLayout } from '../pcb/layout';
import { PrintedCircuitBoard } from '../pcb/PrintedCircuitBoard';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { RoundedBox, Tag } from './_lesson-scene-kit';
import { lathe, seeded } from './_power-shared';
import { Slab } from './_scene-kit';
import BatteryAa from './battery-aa';

export type StationState = 'dormindo' | 'medindo' | 'transmitindo' | 'fora';

export interface FieldStationProps {
  state?: StationState;
  /** The soil probe is connected. */
  probe?: boolean;
  rain?: boolean;
  /** Soil moisture, 0 to 1: wet soil is darker. */
  moisture?: number;
}

const STATES: readonly StationState[] = ['dormindo', 'medindo', 'transmitindo', 'fora'];
const WHAT: Record<StationState, string> = {
  dormindo: 'A estação dorme, com o rádio desligado.',
  medindo: 'A estação mede, com o sensor de solo ligado.',
  transmitindo: 'A estação transmite: ondas saem da antena.',
  fora: 'A estação está fora da rede, com a luz vermelha acesa.',
};

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    state: STATES.includes(p.state as StationState) ? (p.state as StationState) : 'dormindo',
    probe: p.probe !== false,
    rain: p.rain === true,
    moisture: Math.min(1, Math.max(0, Number(p.moisture))) || 0,
  };
};

export const meta: PartMeta = {
  id: 'field-station',
  label: 'Estação de campo LoRaWAN',
  category: 'cenas',
  summary:
    'Uma estação agrícola a pilha: sensor de umidade enterrado, pluviômetro e um rádio que fala com um gateway a quilômetros.',
  defaults: { state: 'transmitindo', probe: true, rain: false, moisture: 0.5 },
  controls: {
    state: {
      kind: 'select',
      label: 'O que ela faz',
      options: [
        { value: 'dormindo', label: 'Dorme' },
        { value: 'medindo', label: 'Mede' },
        { value: 'transmitindo', label: 'Transmite' },
        { value: 'fora', label: 'Fora da rede' },
      ],
    },
    probe: { kind: 'toggle', label: 'Sensor de solo ligado' },
    rain: { kind: 'toggle', label: 'Chuva' },
    moisture: { kind: 'number', label: 'Umidade do solo', min: 0, max: 1, step: 0.1 },
  },
  annotations: [
    { at: [-40, 650, 30], text: 'Antena de 915 MHz, no ponto mais alto' },
    { at: [-40, 330, 88], text: 'Placa com o rádio e duas pilhas AA de lítio' },
    { at: [185, 290, 46], text: 'Pluviômetro: cada virada da báscula é 0,2 mm' },
    { at: [60, -96, 156], text: 'Sensor capacitivo de umidade, na altura das raízes' },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Estação de campo num poste, com o solo em corte. ${WHAT[p.state]} ${p.probe ? '' : 'O fio do sensor de solo está solto. '}${p.rain ? 'Está chovendo.' : ''}`.trim();
  },
  view: [0.34, 0.24, 1],
  stage: {
    margin: 0.92,
    environment: 'externo',
    exposure: 1.45,
    surface: false,
    background: '#bcd6e6',
  },
};

const GROUND: Vec3 = [640, 190, 300];
const FRONT = GROUND[2] / 2;
const POLE_X = -40;
const PROBE: Vec3 = [60, -96, FRONT + 1];

export default function FieldStation(props: FieldStationProps) {
  const p = resolve(props as PartProps);
  return (
    <group>
      <Ground moisture={p.moisture} />
      <Grass />
      <Pole />
      <Enclosure state={p.state} />
      <Antenna />
      <Waves on={p.state === 'transmitindo'} />
      <RainGauge />
      <Probe on={p.state === 'medindo'} connected={p.probe} />
      {p.rain && <Rain />}
    </group>
  );
}

const DRY = new Color('#c39a6c');
const WET = new Color('#6b4a30');

/** Block of soil in section: topsoil with roots over a paler subsoil with stones. */
function Ground({ moisture }: { moisture: number }) {
  const section = useCanvasTexture(
    (c, w, h) => {
      const r = seeded(49);
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#6f6f6f');
      g.addColorStop(0.35, '#a6a6a6');
      g.addColorStop(0.55, '#d2d2d2');
      g.addColorStop(1, '#f4f4f4');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        const s = 0.8 + r() * 3;
        c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.16})` : `rgba(0,0,0,${r() * 0.22})`;
        c.fillRect(r() * w, r() * h, s, s);
      }
      for (let i = 0; i < 46; i++) {
        const y = h * (0.35 + r() * 0.62);
        const s = 4 + r() * 13;
        const x = r() * w;
        c.fillStyle = `rgba(${r() > 0.5 ? '235,228,215' : '95,88,80'},0.75)`;
        c.beginPath();
        c.ellipse(x, y, s, s * (0.5 + r() * 0.35), r() * 3, 0, 7);
        c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.3)';
        c.lineWidth = 1;
        c.stroke();
      }
      // Roots.
      for (let i = 0; i < 90; i++) {
        let x = r() * w;
        let y = 0;
        c.strokeStyle = `rgba(245,232,205,${0.22 + r() * 0.3})`;
        c.lineWidth = 0.8 + r() * 1.3;
        c.beginPath();
        c.moveTo(x, y);
        const end = h * (0.16 + r() * 0.3);
        while (y < end) {
          x += (r() - 0.5) * 17;
          y += 5 + r() * 8;
          c.lineTo(x, y);
        }
        c.stroke();
      }
    },
    'field-station-soil',
    { width: 1720, height: 420 },
  );
  const color = useMemo(() => `#${DRY.clone().lerp(WET, moisture).getHexString()}`, [moisture]);
  const [w, h, d] = GROUND;
  return (
    <group>
      <mesh position={[0, -h / 2 - 6, 0]}>
        <boxGeometry args={[w, h, d]} />
        <Material color={color} map={section} roughness={0.96 - moisture * 0.25} />
      </mesh>
      <Slab size={[w + 2, 14, d + 2]} position={[0, -5, 0]} finish="grama" />
    </group>
  );
}

const BLADES = 1500;

/** Blades of grass, denser near the front edge, leaving the pole clear. */
function Grass() {
  const ref = useRef<InstancedMesh>(null);
  const blade = useDisposable(() => {
    const g = lathe(
      [
        [0, 0],
        [1.5, 0],
        [1.2, 9],
        [0, 24],
      ],
      4,
    );
    g.scale(1, 1, 0.25);
    return g;
  }, []);
  const done = useRef(false);
  useFrame(() => {
    const m = ref.current;
    if (!m || done.current) return;
    done.current = true;
    const r = seeded(7);
    const o = new Object3D();
    const c = new Color();
    for (let i = 0; i < BLADES; i++) {
      const z = FRONT - 3 - Math.pow(r(), 1.6) * (GROUND[2] - 8);
      o.position.set((r() - 0.5) * (GROUND[0] - 8), 1, z);
      o.rotation.set((r() - 0.5) * 0.8, r() * 6.3, (r() - 0.5) * 0.8);
      o.scale.set(1, 0.6 + r() * 1.2, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setHSL(0.235 + r() * 0.05, 0.42 + r() * 0.16, 0.24 + r() * 0.17));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, BLADES]}
      geometry={blade}
      frustumCulled={false}
      userData={{ noFrame: true }}
    >
      <Material color="#ffffff" roughness={0.8} side={DoubleSide} />
    </instancedMesh>
  );
}

const Galvanized = () => <Material preset="zinc" roughness={0.5} color="#b4babf" />;

function Pole() {
  return (
    <group position={[POLE_X, 0, -18]}>
      <mesh position={[0, 230, 0]}>
        <cylinderGeometry args={[14, 14, 460, 48]} />
        <Galvanized />
      </mesh>
      <mesh position={[0, 462, 0]}>
        <cylinderGeometry args={[12, 15, 7, 48]} />
        <Material preset="absBlack" />
      </mesh>
      {/* Concrete footing and the arm of the rain gauge. */}
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[40, 46, 18, 48]} />
        <Material color="#a9a59c" roughness={0.95} grain={0.1} />
      </mesh>
      <mesh position={[110, 130, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[8, 8, 240, 36]} />
        <Galvanized />
      </mesh>
      {[130, 250, 390].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[17, 17, 16, 48]} />
          <Material preset="steel" />
        </mesh>
      ))}
    </group>
  );
}

const BOX: Vec3 = [POLE_X, 320, 30];
const SCALE = 1.35;

const BOARD: PcbLayout = {
  width: 74,
  height: 100,
  thickness: 1.6,
  corner: 3,
  copper: 'both',
  mask: 'verde',
  finish: 'enig',
  pads: Array.from({ length: 8 }, (_, i) => ({
    at: [8 + i * 5.08, 94] as [number, number],
    size: 2.6,
    drill: 1.2,
  })),
  traces: [
    {
      points: [
        [13, 92],
        [13, 72],
        [22, 63],
        [28, 63],
      ],
      width: 0.5,
    },
    {
      points: [
        [23, 92],
        [23, 80],
        [31, 72],
      ],
      width: 0.5,
    },
    {
      points: [
        [46, 52],
        [56, 42],
        [56, 26],
      ],
      width: 0.5,
    },
    {
      points: [
        [44, 50],
        [50, 44],
        [50, 26],
      ],
      width: 0.5,
    },
    {
      points: [
        [56, 12],
        [56, 3],
      ],
      width: 1.1,
    },
    {
      points: [
        [8, 92],
        [8, 40],
        [14, 34],
      ],
      width: 1,
    },
  ],
  vias: [{ at: [18, 50] }, { at: [62, 60] }, { at: [64, 78] }, { at: [30, 30] }],
  holes: [
    { at: [5, 5], drill: 3 },
    { at: [69, 5], drill: 3 },
    { at: [69, 90], drill: 3 },
  ],
  silk: [
    { kind: 'text', at: [24, 14], text: 'ESTACAO-01', size: 3 },
    { kind: 'text', at: [26, 87], text: 'SOLO  CHUVA', size: 2.4 },
  ],
};

/** IP65 box: grey base, clear lid with four screws, cable glands below. */
function Enclosure({ state }: { state: StationState }) {
  const W = 130;
  const H = 180;
  const D = 64;
  const tx = state === 'transmitindo';
  const out = state === 'fora';
  const busy = state !== 'dormindo';
  const led = out ? '#ff3a2a' : tx ? '#39a7ff' : '#35ff8a';
  return (
    <group position={BOX} scale={SCALE}>
      <RoundedBox size={[W, H, D * 0.62]} radius={7} position={[0, 0, -2]}>
        <Material preset="absGray" color="#c3c7ca" roughness={0.5} />
      </RoundedBox>
      <RoundedBox size={[W - 9, H - 9, 2]} radius={0.9} position={[0, 0, 18.2]}>
        <Material color="#8f9599" roughness={0.65} />
      </RoundedBox>
      <group position={[-15, 18, 23]} rotation={[Math.PI / 2, 0, 0]}>
        <PrintedCircuitBoard layout={BOARD} />
        <group position={[0, 1.6, 0]}>
          <RoundedBox size={[22, 3, 18]} radius={0.6} position={[16, 1.5, -31]}>
            <Material preset="nickel" roughness={0.36} />
          </RoundedBox>
          <mesh position={[0, 0.9, 7]}>
            <boxGeometry args={[14, 1.8, 14]} />
            <Material preset="epoxyBlack" />
          </mesh>
          <Tag
            text="M4 · LoRa"
            width={12}
            height={4}
            position={[0, 1.85, 7]}
            rotation={[-Math.PI / 2, 0, 0]}
            color="#c8ccd0"
          />
          <Tag
            text="915 MHz"
            width={17}
            height={5}
            position={[16, 3.1, -31]}
            rotation={[-Math.PI / 2, 0, 0]}
            color="#4b4f54"
          />
          <mesh position={[-20, 1.3, 4]}>
            <sphereGeometry args={[2.6, 24, 16]} />
            <Material
              color={busy ? led : '#56605a'}
              roughness={0.25}
              {...emission(led, busy ? 1 : 0, 3)}
            />
          </mesh>
          <RoundedBox size={[44, 9, 9]} radius={1} position={[-11, 4.5, 41]}>
            <Material preset="pbtGreen" />
          </RoundedBox>
        </group>
      </group>
      <GlowSprite color={led} intensity={busy ? 0.9 : 0} size={46} position={[-35, 14, 32]} />
      {/* The two cells, side by side, in the lower right. */}
      {[0, 1].map((i) => (
        <group
          key={i}
          position={[41 + i * 1.4, 20, 21]}
          rotation={[0, 0, i ? -Math.PI / 2 : Math.PI / 2]}
        >
          <BatteryAa size="AA" />
        </group>
      ))}
      <mesh position={[0, 0, 26]} userData={{ noShadow: true }} renderOrder={3}>
        <boxGeometry args={[W - 1, H - 1, 28]} />
        <Material
          color="#e6f2f8"
          transparent
          opacity={0.13}
          roughness={0.04}
          depthWrite={false}
          clearcoat={1}
          clearcoatRoughness={0.03}
        />
      </mesh>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((y) => (
          <mesh
            key={`${x}${y}`}
            position={[x * (W / 2 - 9), y * (H / 2 - 9), 41]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[4, 4, 3, 28]} />
            <Material preset="steel" roughness={0.3} />
          </mesh>
        )),
      )}
      {[-32, 30].map((x) => (
        <group key={x} position={[x, -H / 2, 0]}>
          <mesh position={[0, -5, 0]}>
            <cylinderGeometry args={[9, 9, 10, 6]} />
            <Material preset="absBlack" />
          </mesh>
          <mesh position={[0, -14, 0]}>
            <cylinderGeometry args={[7.5, 6, 9, 32]} />
            <Material preset="absBlack" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const ANT_TOP: Vec3 = [POLE_X, 650, 30];

function Antenna() {
  return (
    <group position={[POLE_X, 441, 30]}>
      <mesh position={[0, 7, 0]}>
        <cylinderGeometry args={[9, 10, 15, 6]} />
        <Material preset="nickel" />
      </mesh>
      <mesh position={[0, 108, 0]}>
        <cylinderGeometry args={[6.2, 7.6, 188, 40]} />
        <Material color="#f1f1ec" roughness={0.38} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, 202, 0]}>
        <sphereGeometry args={[6.2, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Material color="#f1f1ec" roughness={0.38} clearcoat={0.4} />
      </mesh>
    </group>
  );
}

const RINGS = 4;
const ARC = 1.5;

/** Arcs that leave the antenna to both sides and fade. */
function Waves({ on }: { on: boolean }) {
  const ref = useRef<Group>(null);
  const next = useNextFrame();
  useFrame(({ clock }) => {
    if (!on || !ref.current) return;
    ref.current.children.forEach((child, i) => {
      const k = (clock.elapsedTime * 0.45 + i / RINGS) % 1;
      child.scale.setScalar(26 + k * 150);
      const m = (child as Mesh).material as MeshStandardMaterial;
      m.opacity = 0.85 * (1 - k) * Math.min(1, k * 8);
    });
    next();
  });
  if (!on) return null;
  return (
    <group ref={ref} position={[ANT_TOP[0], ANT_TOP[1] - 60, ANT_TOP[2]]}>
      {Array.from({ length: RINGS * 2 }, (_, i) => (
        <mesh
          key={i}
          rotation={[0, 0, (i < RINGS ? 0 : Math.PI) - ARC / 2]}
          userData={{ noShadow: true, noFrame: true }}
        >
          <torusGeometry args={[1, 0.022, 8, 48, ARC]} />
          <meshStandardMaterial
            color="#1478d4"
            emissive="#1478d4"
            emissiveIntensity={0.7}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Tipping-bucket gauge: white funnel over a housing with the bucket window. */
function RainGauge() {
  const shell = useDisposable(
    () =>
      lathe(
        [
          [58, 0],
          [60, 2],
          [60, 92],
          [66, 104],
          [66, 168],
          [64, 168],
          [63, 106],
          [8, 62],
          [4, 62],
          [4, 58],
          [56, 92],
          [57, 2],
          [58, 0],
        ],
        96,
      ),
    [],
  );
  return (
    <group position={[POLE_X + 225, 138, -18]}>
      <mesh position={[0, -4, 0]}>
        <cylinderGeometry args={[62, 62, 8, 72]} />
        <Material preset="absBlack" roughness={0.6} />
      </mesh>
      <mesh geometry={shell}>
        <Material color="#eef0ee" roughness={0.42} clearcoat={0.3} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 168, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[65, 1.6, 14, 96]} />
        <Material preset="brushedAluminum" />
      </mesh>
      <Tag text="0,2 mm" width={42} height={13} position={[0, 46, 60.6]} color="#40464d" />
    </group>
  );
}

/** Capacitive probe: a black laminate blade with its two electrodes. */
function Probe({ on, connected }: { on: boolean; connected: boolean }) {
  const top: Vec3 = [PROBE[0], PROBE[1] + 78, PROBE[2] + 3];
  const gland: Vec3 = [BOX[0] - 43, BOX[1] - 144, BOX[2]];
  const end: Vec3 = connected ? top : [PROBE[0] - 50, 12, FRONT + 26];
  return (
    <group>
      <group position={PROBE}>
        <RoundedBox size={[25, 118, 3]} radius={1.2}>
          <Material color="#1d1f22" roughness={0.45} clearcoat={0.5} />
        </RoundedBox>
        <RoundedBox size={[29, 42, 15]} radius={4} position={[0, 60, 2]}>
          <Material color="#2f6f4a" roughness={0.5} />
        </RoundedBox>
        {[-6, 6].map((x) => (
          <mesh key={x} position={[x, -10, 1.7]}>
            <boxGeometry args={[7, 84, 0.3]} />
            <Material
              preset="copper"
              color={on ? '#ffcf9a' : '#b77d54'}
              {...emission('#39d98a', on ? 1 : 0, 0.8)}
            />
          </mesh>
        ))}
        <GlowSprite color="#4dffa6" intensity={on ? 0.7 : 0} size={150} position={[0, -10, 8]} />
      </group>
      <Wire
        points={[
          gland,
          [gland[0] - 4, gland[1] - 50, gland[2] + 2],
          [POLE_X - 30, 70, 30],
          [POLE_X - 8, 24, 50],
          [POLE_X + 30, 16, 90],
          [connected ? top[0] - 8 : end[0] - 16, connected ? 16 : 22, FRONT - 8],
          [end[0], end[1] + (connected ? 8 : 0), end[2]],
          ...(connected ? [top] : []),
        ]}
        radius={3.2}
        smooth
        material={{ preset: 'rubber', color: '#26282b' }}
      />
      {!connected &&
        ['#c8231b', '#e6e6e0', '#1b1b1d'].map((color, i) => (
          <Wire
            key={color}
            points={[
              end,
              [end[0] + 8, end[1] + (i - 1) * 4, end[2] + 4],
              [end[0] + 17, end[1] + (i - 1) * 8 - 3, end[2] + 8],
            ]}
            radius={1}
            smooth
            material={{ preset: 'pvc', color }}
          />
        ))}
      <Wire
        points={[
          [BOX[0] + 40, BOX[1] - 144, BOX[2]],
          [BOX[0] + 44, BOX[1] - 175, BOX[2] + 2],
          [BOX[0] + 90, BOX[1] - 206, BOX[2] - 20],
          [BOX[0] + 170, BOX[1] - 206, BOX[2] - 40],
          [BOX[0] + 205, BOX[1] - 190, BOX[2] - 48],
        ]}
        radius={2.8}
        smooth
        material={{ preset: 'rubber', color: '#26282b' }}
      />
      <Anchor name="fs-probe" position={[PROBE[0], PROBE[1], PROBE[2] + 8]} />
    </group>
  );
}

const DROPS = 260;

function Rain() {
  const ref = useRef<InstancedMesh>(null);
  const next = useNextFrame();
  const drops = useMemo(() => {
    const r = seeded(15);
    return Array.from({ length: DROPS }, () => ({
      x: (r() - 0.5) * GROUND[0],
      z: (r() - 0.5) * GROUND[2],
      f: r(),
      v: 1.1 + r() * 0.5,
    }));
  }, []);
  const o = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    drops.forEach((d, i) => {
      const k = (clock.elapsedTime * d.v + d.f) % 1;
      o.position.set(d.x, 720 * (1 - k), d.z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    next();
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, DROPS]}
      frustumCulled={false}
      userData={{ noShadow: true, noFrame: true }}
    >
      <cylinderGeometry args={[0.9, 0.9, 30, 6]} />
      <Material color="#dcecf7" transparent opacity={0.6} roughness={0.1} depthWrite={false} />
    </instancedMesh>
  );
}
