/**
 * Bean-to-cup coffee machine (lesson 41.3), 240 × 360 × 330 mm: bean hopper
 * with the burr grinder under it, coffee spout, drip tray with a steel grid,
 * water tank on the side, display and buttons. It follows the states of the
 * lesson's state machine: each one turns on the actuators its entry action
 * names, so the student sees the heater, the grinder or the pump at work.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { DoubleSide, type InstancedMesh, Object3D, type Group, type Mesh } from 'three';
import { Anchor } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Smoke } from '../fx/Smoke';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Display, RoundedBox, Tag } from './_lesson-scene-kit';
import { lathe, merge, seeded } from './_power-shared';
import { box } from './_mcu-parts';

export type CoffeeState = 'desligada' | 'aquecendo' | 'pronta' | 'moendo' | 'extraindo' | 'erro';

export interface CoffeeMachineProps {
  state?: CoffeeState;
  cup?: boolean;
}

const STATES: readonly CoffeeState[] = [
  'desligada',
  'aquecendo',
  'pronta',
  'moendo',
  'extraindo',
  'erro',
];
const TEXT: Record<CoffeeState, string> = {
  desligada: '',
  aquecendo: 'AQUECENDO',
  pronta: 'PRONTA',
  moendo: 'MOENDO',
  extraindo: 'EXTRAINDO',
  erro: 'SEM ÁGUA',
};
const WHAT: Record<CoffeeState, string> = {
  desligada: 'desligada, com o display apagado',
  aquecendo: 'aquecendo a água, com a resistência acesa',
  pronta: 'pronta, esperando o botão de café',
  moendo: 'moendo os grãos',
  extraindo: 'com a bomba ligada e o café caindo na xícara',
  erro: 'parada por falta de água, com o LED vermelho aceso',
};

const W = 240;
const H = 330;
const D = 300;
const NICHE = { w: 150, h: 150, y: 48 };
const FRONT = D / 2;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    state: STATES.includes(p.state as CoffeeState) ? (p.state as CoffeeState) : 'pronta',
    cup: p.cup !== false,
  };
};

export const meta: PartMeta = {
  id: 'coffee-machine',
  label: 'Máquina de café automática',
  category: 'cenas',
  summary:
    'Uma máquina de café que mói o grão na hora, com cada estado do firmware visível: aquecendo, pronta, moendo, extraindo ou sem água.',
  defaults: { state: 'extraindo', cup: true },
  controls: {
    state: {
      kind: 'select',
      label: 'Estado',
      options: [
        { value: 'desligada', label: 'Desligada' },
        { value: 'aquecendo', label: 'Aquecendo' },
        { value: 'pronta', label: 'Pronta' },
        { value: 'moendo', label: 'Moendo' },
        { value: 'extraindo', label: 'Extraindo' },
        { value: 'erro', label: 'Sem água' },
      ],
    },
    cup: { kind: 'toggle', label: 'Copo no lugar' },
  },
  annotations: [
    { at: [-38, H + 42, -30], text: 'Grãos, com o moedor embaixo' },
    { at: [W / 2 + 32, 190, -20], text: 'Reservatório de água, com sensor de nível' },
    { at: [0, 292, FRONT + 2], text: 'Display e botões: os eventos do usuário' },
    { at: [0, 186, FRONT - 6], text: 'Bico: a bomba empurra a água quente pelo pó' },
    { at: [0, 56, FRONT + 20], text: 'Sensor do copo: a guarda do botão de café' },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Máquina de café automática ${WHAT[p.state]}. ${p.cup ? 'A xícara está no lugar.' : 'Não há xícara no lugar.'}`;
  },
  view: [0.55, 0.42, 1],
  stage: { margin: 1 },
};

export default function CoffeeMachine(props: CoffeeMachineProps) {
  const p = resolve(props as PartProps);
  const body = useRef<Group>(null);
  const grinding = p.state === 'moendo';
  useFrame(({ clock, invalidate }) => {
    if (!body.current) return;
    // The grinder shakes the case a fraction of a millimetre.
    const t = clock.elapsedTime;
    body.current.position.x = grinding ? Math.sin(t * 83) * 0.35 : 0;
    body.current.rotation.z = grinding ? Math.sin(t * 61) * 0.0006 : 0;
    if (grinding) invalidate();
  });
  return (
    <group>
      <group ref={body}>
        <Case state={p.state} />
        <Hopper spinning={grinding} />
        <Tank level={p.state === 'erro' ? 0.04 : 0.72} />
        <Panel state={p.state} cup={p.cup} />
        <Spout />
        <Tray cup={p.cup} />
      </group>
      {p.cup && <Cup state={p.state} />}
      {p.state === 'extraindo' && <Pour cup={p.cup} />}
    </group>
  );
}

const Shell = () => (
  <Material
    preset="absBlack"
    color="#202226"
    roughness={0.38}
    clearcoat={0.35}
    clearcoatRoughness={0.3}
  />
);

function Case({ state }: { state: CoffeeState }) {
  const heat = emission('#ff5a1f', state === 'aquecendo' ? 1 : 0, 1.6);
  const back = -D / 2;
  const side = (W - NICHE.w) / 2;
  const top = NICHE.y + NICHE.h;
  const nicheBack = 20;
  return (
    <group>
      {/* Back block, the two cheeks and the head around the cup niche. */}
      <RoundedBox
        size={[W, H - 8, nicheBack - back]}
        radius={16}
        position={[0, 8 + (H - 8) / 2, (back + nicheBack) / 2]}
      >
        <Shell />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox
          key={s}
          size={[side, H - 8, FRONT - nicheBack + 40]}
          radius={12}
          position={[s * (W / 2 - side / 2), 8 + (H - 8) / 2, (FRONT + nicheBack - 40) / 2]}
        >
          <Shell />
        </RoundedBox>
      ))}
      <RoundedBox
        size={[W - 2, H - top, FRONT - nicheBack + 40]}
        radius={12}
        position={[0, top + (H - top) / 2, (FRONT + nicheBack - 40) / 2 + 1]}
      >
        <Shell />
      </RoundedBox>
      <RoundedBox
        size={[W - 2, NICHE.y - 8, FRONT - nicheBack + 40]}
        radius={10}
        position={[0, 8 + (NICHE.y - 8) / 2, (FRONT + nicheBack - 40) / 2]}
      >
        <Shell />
      </RoundedBox>
      {/* Brushed steel back of the niche, lit by the heater window. */}
      <mesh position={[0, NICHE.y + NICHE.h / 2, nicheBack + 0.6]}>
        <planeGeometry args={[NICHE.w, NICHE.h]} />
        <Material preset="brushedAluminum" color="#9da1a6" roughness={0.36} />
      </mesh>
      {/* Slot where the boiler shows through: dark, orange while it heats. */}
      <mesh position={[0, NICHE.y + 70, nicheBack + 1]}>
        <boxGeometry args={[104, 5, 1]} />
        <Material color="#1a1210" roughness={0.3} {...heat} />
      </mesh>
      <GlowSprite
        color="#ff6a2a"
        intensity={state === 'aquecendo' ? 0.9 : 0}
        size={120}
        position={[0, NICHE.y + 70, nicheBack + 4]}
      />
      {/* Chrome trim around the head, and the feet. */}
      <RoundedBox
        size={[W + 2, 3, FRONT - nicheBack + 44]}
        radius={1.4}
        position={[0, top + 46, (FRONT + nicheBack - 40) / 2]}
      >
        <Material preset="steel" color="#8b8e93" roughness={0.42} />
      </RoundedBox>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh key={`${x}${z}`} position={[x * 92, 4.5, z * 118]}>
            <cylinderGeometry args={[14, 12, 9, 32]} />
            <Material preset="rubber" />
          </mesh>
        )),
      )}
      {/* Top plate that warms the cups. */}
      <RoundedBox size={[96, 3, 200]} radius={1.4} position={[62, H + 0.6, -20]}>
        <Material preset="steel" color="#8e9196" roughness={0.5} />
      </RoundedBox>
    </group>
  );
}

function Panel({ state, cup }: { state: CoffeeState; cup: boolean }) {
  const on = state !== 'desligada';
  const error = state === 'erro';
  const z = FRONT + 1.6;
  const power = emission('#4dff9a', on && !error ? 1 : 0, 2.4);
  const red = emission('#ff2a1c', error ? 1 : 0, 3);
  const ready = emission('#ffffff', state === 'pronta' && cup ? 1 : 0, 1.6);
  const buttons: { x: number; label: string; glow: ReturnType<typeof emission>; off: string }[] = [
    { x: -76, label: 'LIGA', glow: power, off: '#3a3f44' },
    { x: 76, label: 'CAFÉ', glow: ready, off: '#4a4d52' },
  ];
  return (
    <group>
      <RoundedBox size={[196, 62, 3]} radius={1.4} position={[0, 288, z - 1]}>
        <Material color="#0b0c0e" roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} />
      </RoundedBox>
      <Display
        text={TEXT[state] || ' '}
        width={96}
        height={30}
        position={[0, 292, z + 0.7]}
        color={error ? '#ff6a55' : '#cfe9ff'}
      />
      {buttons.map((b) => (
        <group key={b.label} position={[b.x, 292, z + 0.6]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[13, 13, 2, 56]} />
            <Material preset="chrome" roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1]}>
            <cylinderGeometry args={[10.6, 10.6, 2.2, 56]} />
            <Material color={b.off} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 2.3]}>
            <torusGeometry args={[8, 0.7, 10, 48]} />
            <Material color={b.off} roughness={0.3} {...b.glow} />
          </mesh>
          <Tag text={b.label} width={22} height={6} position={[0, -19, 0.4]} color="#b9bec4" />
        </group>
      ))}
      <mesh position={[0, 268, z + 0.7]}>
        <circleGeometry args={[2.4, 28]} />
        <Material color={error ? '#ff8a7e' : '#3a1210'} roughness={0.3} {...red} />
      </mesh>
      <GlowSprite
        color="#ff3a2a"
        intensity={error ? 0.8 : 0}
        size={30}
        position={[0, 268, z + 2]}
      />
    </group>
  );
}

const BEANS = 520;
const HOPPER: Vec3 = [-50, H, -30];

/** Transparent hopper full of roasted beans; they jitter while the burrs turn. */
function Hopper({ spinning }: { spinning: boolean }) {
  const beans = useRef<InstancedMesh>(null);
  const glass = useDisposable(
    () =>
      lathe(
        [
          [34, 0],
          [50, 20],
          [52, 70],
          [50.4, 70],
          [48.4, 20.6],
          [33, 1.4],
        ],
        72,
      ),
    [],
  );
  const core = useDisposable(
    () =>
      lathe([
        [0, 4],
        [29, 4],
        [41, 20],
        [41, 52],
        [0, 58],
      ]),
    [],
  );
  const bean = useDisposable(() => {
    // An ellipsoid with the crease along its flat side.
    const half = lathe(
      [
        [0, -5.4],
        [2.2, -4.7],
        [3.5, -2.6],
        [3.9, 0],
        [3.5, 2.6],
        [2.2, 4.7],
        [0, 5.4],
      ],
      14,
      { angle: 180 },
    );
    return merge([half.scale(1, 1, 0.68), box(0.5, 8.6, 0.5, 0, -4.3, 2.55)]);
  }, []);
  const poses = useMemo(() => {
    const r = seeded(41);
    const GOLDEN = Math.PI * (3 - Math.sqrt(5));
    return Array.from({ length: BEANS }, (_, i) => {
      // Only what can be seen: a layer against the glass and a heaped top, over a solid core.
      const wall = i < BEANS * 0.68;
      const k = wall ? i / (BEANS * 0.68) : (i - BEANS * 0.68) / (BEANS * 0.32);
      const y = wall ? 6 + k * 46 : 0;
      const limit = (y < 20 ? 31 + y * 0.85 : 47.5) - 4;
      const a = i * GOLDEN + r() * 0.5;
      const rad = wall ? limit - r() * 2 : 44 * Math.sqrt(k);
      return {
        p: [
          Math.cos(a) * rad,
          wall ? y : 53 + (1 - rad / 44) * 7 + r() * 2,
          Math.sin(a) * rad,
        ] as Vec3,
        q: [r() * 6.3, r() * 6.3, r() * 6.3] as Vec3,
        f: r() * 6.3,
      };
    });
  }, []);
  const dummy = useMemo(() => new Object3D(), []);
  const place = (mesh: InstancedMesh, t: number, shake: number) => {
    poses.forEach((b, i) => {
      dummy.position.set(
        b.p[0] + Math.sin(t * 40 + b.f) * shake,
        b.p[1] + Math.abs(Math.sin(t * 31 + b.f * 2)) * shake * 1.6,
        b.p[2] + Math.cos(t * 37 + b.f) * shake,
      );
      dummy.rotation.set(b.q[0] + shake * Math.sin(t * 9 + b.f) * 0.2, b.q[1], b.q[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const was = useRef<boolean | null>(null);
  useFrame(({ clock }) => {
    if (!beans.current || (!spinning && was.current === false)) return;
    place(beans.current, clock.elapsedTime, spinning ? 0.6 : 0);
    was.current = spinning;
  });
  return (
    <group position={HOPPER}>
      <mesh position={[0, 2, 0]}>
        <cylinderGeometry args={[40, 46, 6, 64]} />
        <Material preset="absBlack" />
      </mesh>
      <instancedMesh ref={beans} args={[bean, undefined, BEANS]} frustumCulled={false} castShadow>
        <meshStandardMaterial color="#5b2f17" roughness={0.45} />
      </instancedMesh>
      <mesh geometry={core}>
        <meshStandardMaterial color="#1d0d06" roughness={0.9} />
      </mesh>
      <mesh geometry={glass} position={[0, 3, 0]}>
        <meshPhysicalMaterial
          color="#dfe6ea"
          transparent
          opacity={0.1}
          roughness={0.05}
          clearcoat={1}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 75, 0]}>
        <cylinderGeometry args={[53, 54, 7, 72]} />
        <Material preset="absBlack" roughness={0.35} />
      </mesh>
      <mesh position={[0, 82, 0]}>
        <cylinderGeometry args={[9, 11, 8, 40]} />
        <Material preset="chrome" roughness={0.2} />
      </mesh>
    </group>
  );
}

const TANK = { w: 58, h: 232, d: 190 };

function Tank({ level }: { level: number }) {
  const water = useRef<Mesh>(null);
  const shown = useRef(level);
  useFrame(({ invalidate }, dt) => {
    if (!water.current) return;
    const next = shown.current + (level - shown.current) * Math.min(1, dt * 3);
    if (Math.abs(next - shown.current) > 1e-4) invalidate();
    shown.current = next;
    water.current.scale.y = next;
    water.current.position.y = 6 + ((TANK.h - 12) * next) / 2;
  });
  return (
    <group position={[W / 2 + TANK.w / 2 + 1, 12, -40]}>
      <RoundedBox size={[TANK.w + 4, 12, TANK.d + 4]} radius={5} position={[0, 0, 0]}>
        <Shell />
      </RoundedBox>
      <mesh ref={water} position={[0, 100, 0]}>
        <boxGeometry args={[TANK.w - 6, TANK.h - 12, TANK.d - 6]} />
        <meshPhysicalMaterial
          color="#8fc7e6"
          transparent
          opacity={0.45}
          roughness={0.04}
          depthWrite={false}
        />
      </mesh>
      <RoundedBox size={[TANK.w, TANK.h, TANK.d]} radius={8} position={[0, TANK.h / 2 + 4, 0]}>
        <meshPhysicalMaterial
          color="#d7e4ec"
          transparent
          opacity={0.2}
          roughness={0.04}
          clearcoat={1}
          depthWrite={false}
        />
      </RoundedBox>
      {/* Level marks and the float of the level sensor. */}
      {[0.1, 0.4, 0.7, 0.95].map((k, i) => (
        <mesh key={k} position={[TANK.w / 2 + 0.2, 10 + (TANK.h - 14) * k, 60]}>
          <boxGeometry args={[0.3, 1, i % 3 === 0 ? 22 : 13]} />
          <Material color="#eef3f6" roughness={0.6} />
        </mesh>
      ))}
      <RoundedBox size={[TANK.w + 4, 12, TANK.d + 4]} radius={5} position={[0, TANK.h + 8, 0]}>
        <Shell />
      </RoundedBox>
    </group>
  );
}

const NOZZLE_X = 13;
const NOZZLE: Vec3 = [0, 168, FRONT - 34];

function Spout() {
  return (
    <group position={NOZZLE}>
      <RoundedBox size={[62, 46, 50]} radius={9} position={[0, 27, 0]}>
        <Material preset="absBlack" roughness={0.35} />
      </RoundedBox>
      <RoundedBox size={[63, 5, 51]} radius={2} position={[0, 12, 0]}>
        <Material preset="chrome" roughness={0.14} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * NOZZLE_X, 1, 0]}>
          <cylinderGeometry args={[6.5, 4.6, 14, 36]} />
          <Material preset="chrome" roughness={0.14} />
        </mesh>
      ))}
    </group>
  );
}

const GRID_Y = NICHE.y + 2;
const CUP_Z = FRONT - 34;

function Tray({ cup }: { cup: boolean }) {
  const grid = useDisposable(() => {
    const bars = Array.from({ length: 21 }, (_, i) => box(2.2, 2, 116, (i - 10) * 6.6, 0, 0));
    return merge([
      ...bars,
      box(142, 3, 3, 0, -0.5, 57),
      box(142, 3, 3, 0, -0.5, -57),
      box(3, 3, 117, 70.5, -0.5, 0),
      box(3, 3, 117, -70.5, -0.5, 0),
    ]);
  }, []);
  const glow = emission('#39c6ff', cup ? 1 : 0, 2);
  return (
    <group>
      <RoundedBox size={[148, 34, 140]} radius={8} position={[0, 30, FRONT - 40]}>
        <Material preset="absBlack" color="#141518" roughness={0.4} />
      </RoundedBox>
      <mesh geometry={grid} position={[0, GRID_Y - 2, CUP_Z]}>
        <Material preset="steel" roughness={0.24} />
      </mesh>
      {/* Cup sensor window on the front of the tray. */}
      <mesh position={[0, 34, FRONT + 30.2]}>
        <boxGeometry args={[18, 4, 0.8]} />
        <Material color="#123442" roughness={0.2} {...glow} />
      </mesh>
    </group>
  );
}

const CUP_H = 62;

function Cup({ state }: { state: CoffeeState }) {
  const geometry = useDisposable(
    () =>
      lathe(
        [
          [0, 2.5],
          [20, 2.5],
          [21, 0],
          [24, 0],
          [25, 4],
          [33, 22],
          [37, 46],
          [38, CUP_H],
          [37, CUP_H + 0.9],
          [35.4, CUP_H],
          [34.2, 46],
          [30.4, 23],
          [22, 6.5],
          [0, 5.4],
        ],
        80,
        { angle: 70 },
      ),
    [],
  );
  const coffee = useRef<Group>(null);
  const level = useRef(state === 'extraindo' ? 0.35 : 0);
  const filled = useRef(false);
  useFrame(({ invalidate }, dt) => {
    if (!coffee.current) return;
    // The cup fills while the pump runs and stays full after it; grinding starts a new cup.
    if (state === 'extraindo') filled.current = true;
    if (state === 'moendo' || state === 'desligada') filled.current = false;
    const target = filled.current ? 1 : 0;
    const next = level.current + (target - level.current) * Math.min(1, dt * (target ? 0.5 : 6));
    if (Math.abs(next - level.current) > 2e-4) invalidate();
    level.current = next;
    coffee.current.visible = next > 0.03;
    coffee.current.position.y = 9 + next * 38;
    const r = 24 + next * 10.2;
    coffee.current.scale.set(r, 1, r);
  });
  return (
    <group position={[0, GRID_Y, CUP_Z]}>
      <mesh geometry={geometry}>
        <Material
          preset="ceramicWhite"
          color="#f6f4ee"
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.08}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[43, 33, 0]} scale={[0.85, 1, 1]}>
        <torusGeometry args={[16, 4, 20, 48, Math.PI * 1.25]} />
        <Material
          preset="ceramicWhite"
          color="#f6f4ee"
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>
      <group ref={coffee}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1, 64]} />
          <Material color="#2a1208" roughness={0.1} clearcoat={1} />
        </mesh>
        {/* Crema. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
          <ringGeometry args={[0.35, 0.995, 64]} />
          <Material color="#a8692f" roughness={0.5} transparent opacity={0.9} />
        </mesh>
      </group>
      <Anchor name="cm-cup" position={[0, CUP_H, 0]} />
    </group>
  );
}

/** The two streams and the steam. */
function Pour({ cup }: { cup: boolean }) {
  const streams = useRef<Group>(null);
  useFrame(({ clock, invalidate }) => {
    const s = 1 + Math.sin(clock.elapsedTime * 21) * 0.1;
    streams.current?.scale.set(s, 1, s);
    invalidate();
  });
  const bottom = cup ? GRID_Y + 14 : GRID_Y;
  const top = NOZZLE[1] - 5;
  return (
    <group>
      <group position={[0, 0, CUP_Z]}>
        {[-1, 1].map((k) => (
          <group key={k} position={[k * NOZZLE_X, (top + bottom) / 2, 0]}>
            <group ref={k === -1 ? streams : undefined}>
              <mesh>
                <cylinderGeometry args={[1.7, 1.15, top - bottom, 18]} />
                <Material color="#4a2210" roughness={0.12} clearcoat={1} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
      <Smoke
        position={[0, GRID_Y + CUP_H, CUP_Z]}
        intensity={0.5}
        radius={22}
        height={90}
        color="#e9edf0"
        wind={[3, 0, 2]}
      />
    </group>
  );
}
