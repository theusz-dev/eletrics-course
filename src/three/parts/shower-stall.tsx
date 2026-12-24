/**
 * Shower stall with the kit's electric shower running (lesson 7.8). The flow
 * sets how many drops fall and how fast; the water temperature sets the
 * steam, the reading of the wall thermometer and how hot the heating element
 * looks. The stall is shortened (1 m, a real shower sits at 2,1 m) so the
 * shower stays large in the picture; the shower itself is real size.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, CylinderGeometry, Object3D, type Group, type InstancedMesh } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor } from '../core/view';
import { Smoke } from '../fx/Smoke';
import { Material } from '../materials/Material';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import ElectricShower from './electric-shower';
import { useSmooth } from './_em-kit';
import { Display, RoundedBox, Tag, useTileTexture } from './_lesson-scene-kit';

export interface ShowerStallProps {
  mode?: 'verao' | 'inverno';
  /** Flow (L/min), 0 to 10. */
  flow?: number;
  /** Temperature of the water that comes out (°C). */
  celsius?: number;
}

const W = 720;
const D = 520;
const H = 980;
const SHOWER = { y: 660, z: 40 };
const VALVE = { x: 200, y: 330 };
const DROPS = 260;
const FALL = SHOWER.y - 24;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    mode: p.mode === 'verao' ? ('verao' as const) : ('inverno' as const),
    flow: Math.max(0, Math.min(10, Number(p.flow) || 0)),
    celsius: Number(p.celsius) || 0,
  };
};

export const meta: PartMeta = {
  id: 'shower-stall',
  label: 'Box com chuveiro elétrico',
  category: 'saidas',
  summary:
    'Box de banheiro com chuveiro elétrico ligado, registro, água caindo, vapor e um termômetro que mostra a temperatura da água.',
  defaults: { mode: 'inverno', flow: 4, celsius: 47 },
  controls: {
    mode: {
      kind: 'select',
      label: 'Chave',
      options: [
        { value: 'verao', label: 'Verão' },
        { value: 'inverno', label: 'Inverno' },
      ],
    },
    flow: { kind: 'number', label: 'Vazão', min: 0, max: 10, step: 0.5, unit: 'L/min' },
    celsius: { kind: 'number', label: 'Água na saída', min: 10, max: 70, step: 1, unit: '°C' },
  },
  annotations: [
    { at: [0, SHOWER.y + 70, SHOWER.z + 60], text: 'Chuveiro: a resistência fica dentro da água' },
    { at: [VALVE.x, VALVE.y, -D / 2 + 70], text: 'Registro: muda a vazão' },
    { at: [-255, 520, -D / 2 + 20], text: 'Termômetro na água que sai' },
    { at: [150, SHOWER.y + 190, -D / 2 + 30], text: 'Fios do chuveiro: circuito só dele' },
  ],
  describe: (props) => {
    const p = read(props);
    return `Box com chuveiro elétrico na posição ${p.mode === 'verao' ? 'verão' : 'inverno'}, com ${formatNumber(p.flow)} litros por minuto. A água sai a ${formatNumber(Math.round(p.celsius))} °C${p.celsius >= 42 ? ', com bastante vapor' : ''}.`;
  },
  view: [0.5, 0.18, 1.3],
  stage: { margin: 1.08 },
  ground: 'nenhum',
  animated: (props) => read(props).flow > 0,
};

/** Start of every drop: place in the spray, delay and width, the same on every page. */
const SEEDS = (() => {
  let seed = 17;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: DROPS }, () => {
    const r = 42 * Math.sqrt(rand());
    const a = rand() * Math.PI * 2;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, t: rand(), w: 0.8 + rand() * 0.9 };
  });
})();

/** The falling water: thin streaks that speed up as they fall. */
function Water({ flow, celsius }: { flow: number; celsius: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useDisposable(() => new CylinderGeometry(1, 0.7, 1, 6), []);
  const reduced = useReducedMotion();
  const clock = useRef(0);
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => {
    // Hot water is full of tiny bubbles: whiter than cold water.
    const t = Math.max(0, Math.min(1, (celsius - 18) / 34));
    return new Color('#9ccdf2').lerp(new Color('#e6f3fb'), t);
  }, [celsius]);
  const count = Math.round(DROPS * Math.min(1, 0.25 + flow / 12) * (flow > 0 ? 1 : 0));

  useEffect(() => {
    if (mesh.current) mesh.current.count = count;
  }, [count]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    if (!reduced) clock.current += Math.min(dt, 0.05);
    // Free fall from the nozzle speed, which grows with the flow.
    const v0 = 700 + flow * 260;
    const total = (Math.sqrt(v0 * v0 + 2 * 9810 * FALL) - v0) / 9810;
    const spread = 1.1 + flow * 0.06;
    for (let i = 0; i < count; i++) {
      const s = SEEDS[i]!;
      const k = (clock.current / total + s.t) % 1;
      const t = k * total;
      const drop = v0 * t + 4905 * t * t;
      const v = v0 + 9810 * t;
      dummy.position.set(s.x * (1 + k * spread), -drop, s.z * (1 + k * spread));
      dummy.scale.set(s.w * 1.5, Math.min(90, v * 0.016), s.w * 1.5);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.count = count;
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, undefined, DROPS]}
      position={[0, SHOWER.y - 2, SHOWER.z]}
      frustumCulled={false}
      renderOrder={3}
    >
      <Material
        color={color}
        roughness={0.05}
        transparent
        opacity={0.62}
        depthWrite={false}
        emissive={color}
        emissiveIntensity={0.25}
      />
    </instancedMesh>
  );
}

export default function ShowerStall(props: ShowerStallProps) {
  const p = read(props as PartProps);
  const wall = useTileTexture('#c3d9dc', '#eef2f1', { n: 5, variation: 0.05 });
  const floor = useTileTexture('#7f8d92', '#5a6468', { n: 8, variation: 0.09, gap: 0.03 });
  const valve = useRef<Group>(null);
  useSmooth([p.flow], ([f]) => {
    if (valve.current) valve.current.rotation.z = -(f! / 10) * Math.PI * 1.5;
  });
  const hot = Math.max(0, Math.min(1, (p.celsius - 34) / 18));
  const reading = `${formatNumber(Math.round(p.celsius))} °C`;
  const readingColor = p.celsius < 30 ? '#58b4ff' : p.celsius < 42 ? '#5ee08a' : '#ff6a45';

  return (
    <group>
      {/* Tiled walls and floor with the drain. */}
      <mesh position={[0, H / 2, -D / 2 - 20]} receiveShadow>
        <boxGeometry args={[W, H, 40]} />
        <Material color="#ffffff" map={wall} roughness={0.16} clearcoat={0.7} />
      </mesh>
      <mesh position={[-W / 2 - 20, H / 2, -20]} receiveShadow>
        <boxGeometry args={[40, H, D + 40]} />
        <Material color="#ffffff" map={wall} roughness={0.16} clearcoat={0.7} />
      </mesh>
      <mesh position={[-20, -20, -20]} receiveShadow>
        <boxGeometry args={[W + 40, 40, D + 40]} />
        <Material color="#ffffff" map={floor} roughness={p.flow > 0 ? 0.12 : 0.4} />
      </mesh>
      <mesh position={[0, 1.5, SHOWER.z]}>
        <cylinderGeometry args={[60, 60, 5, 48]} />
        <Material preset="chrome" roughness={0.2} />
      </mesh>
      {p.flow > 0 && (
        <mesh position={[0, 4, SHOWER.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
          <circleGeometry args={[150 + p.flow * 9, 56]} />
          <Material
            color="#d8ecf4"
            roughness={0.02}
            transparent
            opacity={0.35}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Pipe out of the wall, the shower hanging from it and its wires. */}
      <mesh position={[0, SHOWER.y + 150, -D / 2 + 5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[32, 32, 10, 40]} />
        <Material preset="absWhite" />
      </mesh>
      <Wire
        points={[
          [0, SHOWER.y + 150, -D / 2],
          [0, SHOWER.y + 150, SHOWER.z],
          [0, SHOWER.y + 118, SHOWER.z],
        ]}
        radius={12}
        bend={24}
        radial={28}
        material={{ preset: 'absWhite' }}
      />
      <group position={[0, SHOWER.y, SHOWER.z]}>
        <ElectricShower mode={p.mode} water={p.flow > 0} heating={p.flow > 0 ? 0.6 : 0} />
      </group>
      <RoundedBox size={[74, 116, 8]} radius={3} position={[150, SHOWER.y + 190, -D / 2 + 4]}>
        <Material preset="absWhite" />
      </RoundedBox>

      {p.flow > 0 && <Water flow={p.flow} celsius={p.celsius} />}
      <Smoke
        position={[0, SHOWER.y - 200, SHOWER.z + 10]}
        intensity={p.flow > 0 ? hot * 1.6 : 0}
        radius={70}
        height={420}
        color="#eef4f7"
        wind={[26, 0, 14]}
      />

      {/* Valve. */}
      <group position={[VALVE.x, VALVE.y, -D / 2]}>
        <mesh position={[0, 0, 5]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[36, 38, 10, 44]} />
          <Material preset="chrome" />
        </mesh>
        <mesh position={[0, 0, 26]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[13, 15, 34, 32]} />
          <Material preset="chrome" />
        </mesh>
        <group ref={valve} position={[0, 0, 50]}>
          {[0, Math.PI / 2].map((a) => (
            <mesh key={a} rotation={[0, 0, a]} castShadow>
              <capsuleGeometry args={[9, 62, 8, 20]} />
              <Material preset="chrome" />
            </mesh>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[17, 19, 22, 32]} />
            <Material preset="chrome" />
          </mesh>
        </group>
        <Anchor name="registro" position={[0, 0, 70]} />
      </group>

      {/* Thermometer. */}
      <group position={[-255, 520, -D / 2]}>
        <RoundedBox size={[230, 130, 22]} radius={9} position={[0, 0, 11]}>
          <Material preset="absWhite" />
        </RoundedBox>
        <Display
          text={reading}
          color={readingColor}
          width={190}
          height={74}
          position={[0, 14, 22.6]}
        />
        <Tag text="água na saída" width={150} height={22} position={[0, -42, 22.6]} />
      </group>
    </group>
  );
}
