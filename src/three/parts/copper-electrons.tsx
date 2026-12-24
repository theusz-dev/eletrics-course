/* eslint-disable react-hooks/immutability -- three.js objects are mutated every frame; the React Compiler is not used. */
/**
 * Inside a copper wire, magnified: the insulation and the copper opened to
 * show the fixed ions of the metal (+) and the free electrons between them.
 * With the circuit open the electrons only jitter; closing it adds a slow
 * drift to the same jitter, against the conventional current. The sizes, the
 * number of electrons and the speeds are illustrative, not to scale.
 */
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type ComponentRef, type ReactNode } from 'react';
import {
  Color,
  DoubleSide,
  LatheGeometry,
  Object3D,
  Vector2,
  Vector3,
  type InstancedMesh,
} from 'three';
import { useReducedMotion } from '../core/motion';
import { useQuality } from '../core/quality';
import { Material } from '../materials/Material';
import { FONT_SANS, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';

export interface CopperElectronsProps {
  /** Circuit closed: there is a drift. */
  closed?: boolean;
  /** Relative size of the current (0,2 to 1). */
  current?: number;
  /** Highlights one electron and draws its path. */
  follow?: boolean;
}

const LENGTH = 100;
const RADIUS = 15;
const AXIS_Y = 24;
const ELECTRONS = 90;
const ION_R = 2.7;
const ELECTRON_R = 1.15;
/** Random speed and drift at full current (mm/s on the model). */
const JITTER = 34;
const DRIFT = 16;
const TRAIL = 90;

/** The opening of the shells, facing the student and a little up. */
const OPEN_FROM = (-52 * Math.PI) / 180;
const OPEN_TO = (118 * Math.PI) / 180;

export const meta: PartMeta = {
  id: 'copper-electrons',
  label: 'Elétrons dentro do fio',
  category: 'conexoes',
  summary:
    'Um pedaço de fio de cobre muito ampliado e aberto: os íons do metal ficam parados e os elétrons livres se agitam entre eles; com o circuito fechado, todos derivam para o mesmo lado.',
  defaults: { closed: true, current: 0.6, follow: false },
  controls: {
    closed: { kind: 'toggle', label: 'Circuito fechado' },
    current: { kind: 'number', label: 'Corrente (relativa)', min: 0.2, max: 1, step: 0.1 },
    follow: { kind: 'toggle', label: 'Seguir um elétron' },
  },
  annotations: (p) => [
    { at: [-20, AXIS_Y, 3], text: 'Íon de cobre: fica preso no lugar' },
    { at: [14, AXIS_Y - 5, 9], text: 'Elétron livre: circula entre os íons' },
    { at: [LENGTH / 2 - 3, AXIS_Y + RADIUS + 2, -4], text: 'Cobre: condutor' },
    { at: [30, AXIS_Y + 19, -8], text: 'Capa de PVC: isolante' },
    ...(p.closed
      ? [
          { at: [-24, 3, 27] as Vec3, text: 'Deriva dos elétrons' },
          { at: [24, 3, 33] as Vec3, text: 'Corrente convencional: sentido oposto' },
        ]
      : []),
  ],
  describe: (p) =>
    p.closed
      ? 'Fio de cobre ampliado, com o circuito fechado: os elétrons livres se agitam em todas as direções e, ao mesmo tempo, derivam devagar para a direita. A corrente convencional aponta para a esquerda. Tamanhos e velocidades são ilustrativos.'
      : 'Fio de cobre ampliado, com o circuito aberto: os elétrons livres se agitam em todas as direções, mas em média não saem do lugar. Tamanhos e velocidades são ilustrativos.',
  view: [0.18, 0.5, 1.5],
  ground: 'nenhum',
  stage: { margin: 1.05 },
  animated: true,
};

/** Positions of the ions: slices of one atom and six around it, turned alternately. */
function ionPositions(): Vec3[] {
  const out: Vec3[] = [];
  const slices = 11;
  for (let i = 0; i < slices; i++) {
    const x = -LENGTH / 2 + 5 + (i * (LENGTH - 10)) / (slices - 1);
    out.push([x, 0, 0]);
    for (let k = 0; k < 6; k++) {
      const a = ((k + (i % 2) / 2) * Math.PI) / 3;
      out.push([x, Math.sin(a) * 10, Math.cos(a) * 10]);
    }
  }
  return out;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** An opened tube along x, with its thickness showing at the opening. */
function OpenTube({
  inner,
  outer,
  length,
  children,
}: {
  inner: number;
  outer: number;
  length: number;
  children: ReactNode;
}) {
  const geometry = useDisposable(() => {
    const h = length / 2;
    const profile = [
      [inner, -h],
      [outer, -h],
      [outer, h],
      [inner, h],
      [inner, -h],
    ].map(([r, y]) => new Vector2(r, y));
    // Crisp edges: each side of the section gets its own points.
    const sharp = profile.slice(1).flatMap((p, i) => [profile[i]!, p]);
    return new LatheGeometry(sharp, 56, OPEN_TO, Math.PI * 2 - (OPEN_TO - OPEN_FROM));
  }, [inner, outer, length]);
  const middle = (inner + outer) / 2;
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh geometry={geometry}>{children}</mesh>
      {[OPEN_FROM, OPEN_TO].map((a) => (
        <mesh
          key={a}
          position={[Math.sin(a) * middle, 0, Math.cos(a) * middle]}
          rotation={[0, a, 0]}
        >
          <boxGeometry args={[0.05, length, outer - inner]} />
          {children}
        </mesh>
      ))}
    </group>
  );
}

/** A flat arrow on the ground; `to` is the side it points to. */
function Arrow({ z, to, color }: { z: number; to: 1 | -1; color: string }) {
  return (
    <group position={[0, 1.2, z]} rotation={[0, 0, to > 0 ? -Math.PI / 2 : Math.PI / 2]}>
      <mesh position={[0, -4, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 52, 20]} />
        <Material preset="absBlack" color={color} />
      </mesh>
      <mesh position={[0, 25, 0]}>
        <coneGeometry args={[2.4, 7, 28]} />
        <Material preset="absBlack" color={color} />
      </mesh>
    </group>
  );
}

export default function CopperElectrons(props: CopperElectronsProps) {
  const p = { ...meta.defaults, ...props } as Required<CopperElectronsProps>;
  const reduced = useReducedMotion();
  const simple = useQuality((s) => s.level === 'baixa');
  const ions = useRef<InstancedMesh>(null);
  const electrons = useRef<InstancedMesh>(null);
  const trail = useRef<ComponentRef<typeof Line>>(null);
  const plus = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#c96f3b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff6ec';
      ctx.font = `800 ${h * 0.5}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Facing the default camera, and again on the other side.
      for (const u of [0.25, 0.75]) ctx.fillText('+', w * u, h * 0.44);
    },
    'ion',
    { width: 512, height: 256 },
  );

  const state = useMemo(() => {
    const random = seeded(42);
    const turn = (v: Vector3) => {
      const z = random() * 2 - 1;
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      return v.set(z, r * Math.cos(a), r * Math.sin(a));
    };
    const list = Array.from({ length: ELECTRONS }, () => {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * (RADIUS - 2.5);
      return {
        at: new Vector3((random() - 0.5) * LENGTH, Math.sin(a) * r, Math.cos(a) * r),
        go: turn(new Vector3()),
        wait: random() * 0.6,
      };
    });
    // The one to follow starts at the right, near the opening.
    list[0]!.at.set(-LENGTH * 0.3, 2, 9);
    return { random, turn, list, dummy: new Object3D(), path: [] as Vector3[], drift: 0 };
  }, []);

  useLayoutEffect(() => {
    const mesh = ions.current;
    if (!mesh) return;
    ionPositions().forEach(([x, y, z], i) => {
      state.dummy.position.set(x, y, z);
      state.dummy.scale.setScalar(1);
      state.dummy.updateMatrix();
      mesh.setMatrixAt(i, state.dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [state]);

  useLayoutEffect(() => {
    const mesh = electrons.current;
    if (!mesh) return;
    for (let i = 0; i < ELECTRONS; i++)
      mesh.setColorAt(i, new Color(i === 0 && p.follow ? '#ffd23f' : '#2f8bff'));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    state.path.length = 0;
  }, [p.follow, state]);

  useFrame((_, delta) => {
    const mesh = electrons.current;
    if (!mesh) return;
    const dt = reduced ? 0 : Math.min(delta, 0.05);
    const target = p.closed ? DRIFT * Math.max(0, Number(p.current)) : 0;
    state.drift += (target - state.drift) * Math.min(1, dt * 4);
    state.list.forEach((e, i) => {
      e.wait -= dt;
      if (e.wait <= 0) {
        // A collision: another direction, chosen at random.
        state.turn(e.go);
        e.wait = 0.12 + state.random() * 0.4;
      }
      e.at.addScaledVector(e.go, JITTER * dt);
      e.at.x += state.drift * dt;
      const r = Math.hypot(e.at.y, e.at.z);
      const limit = RADIUS - ELECTRON_R - 0.3;
      if (r > limit) {
        e.at.y *= limit / r;
        e.at.z *= limit / r;
        state.turn(e.go);
      }
      // What leaves at one end comes back at the other: the wire stays neutral.
      const half = LENGTH / 2 - 1;
      if (Math.abs(e.at.x) > half) {
        e.at.x -= Math.sign(e.at.x) * half * 2;
        if (i === 0) state.path.length = 0;
      }
      state.dummy.position.copy(e.at);
      state.dummy.scale.setScalar(i === 0 && p.follow ? 1.7 : 1);
      state.dummy.updateMatrix();
      mesh.setMatrixAt(i, state.dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;

    if (trail.current) {
      if (dt > 0) state.path.unshift(state.list[0]!.at.clone());
      state.path.length = Math.min(state.path.length, TRAIL);
      const last = state.path[state.path.length - 1] ?? state.list[0]!.at;
      const flat: number[] = [];
      for (let i = 0; i < TRAIL; i++) flat.push(...(state.path[i] ?? last).toArray());
      trail.current.geometry.setPositions(flat);
    }
  });

  return (
    <group>
      <group position={[0, AXIS_Y, 0]}>
        <OpenTube inner={RADIUS + 0.4} outer={RADIUS + 1.8} length={LENGTH}>
          <Material preset="copper" side={DoubleSide} />
        </OpenTube>
        <OpenTube inner={RADIUS + 1.8} outer={RADIUS + 5} length={LENGTH - 18}>
          <Material preset="pvc" color="#a3180f" side={DoubleSide} />
        </OpenTube>
        <instancedMesh ref={ions} args={[undefined, undefined, 77]}>
          <sphereGeometry args={simple ? [ION_R, 20, 14] : [ION_R, 40, 28]} />
          <Material map={plus} color="#ffffff" roughness={0.32} metalness={0.25} clearcoat={0.4} />
        </instancedMesh>
        <instancedMesh
          ref={electrons}
          args={[undefined, undefined, ELECTRONS]}
          frustumCulled={false}
        >
          <sphereGeometry args={simple ? [ELECTRON_R, 12, 8] : [ELECTRON_R, 20, 16]} />
          <Material color="#ffffff" roughness={0.18} clearcoat={0.8} />
        </instancedMesh>
        {p.follow && (
          <Line
            ref={trail}
            points={Array.from({ length: TRAIL }, () => [0, 0, 0] as Vec3)}
            color="#ffd23f"
            lineWidth={2.5}
            transparent
            opacity={0.85}
            frustumCulled={false}
          />
        )}
      </group>
      {p.closed && (
        <>
          <Arrow z={27} to={1} color="#2f8bff" />
          <Arrow z={33} to={-1} color="#e8a013" />
        </>
      )}
    </group>
  );
}
