/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects every frame; this React Compiler rule does not apply here (the compiler is not used). */
/**
 * Furniture and house pieces of the scene parts, in millimetres: sofa, bed,
 * tables, plants, curtains that move with the air, pendant lamps and doors.
 * Generic shapes with real sizes; no brands.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { DoubleSide, Object3D, PlaneGeometry, type InstancedMesh, type Mesh } from 'three';
import { useReducedMotion } from '../core/motion';
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { Vec3 } from '../types';
import { seeded } from './_passive-common';
import { lathe } from './_power-shared';
import { FinishMaterial, LampLight, Slab, realUv } from './_scene-kit';

interface Placed {
  position?: Vec3;
  rotation?: Vec3;
}

export function Sofa({ position, rotation, color = '#7d8a86' }: Placed & { color?: string }) {
  const cushion = (size: Vec3, at: Vec3, key: string, radius = 45) => (
    <Slab key={key} size={size} position={at} radius={radius} finish="tecido" color={color} />
  );
  return (
    <group position={position} rotation={rotation}>
      {cushion([1900, 230, 850], [0, 215, 0], 'base', 40)}
      {cushion([1900, 480, 210], [0, 540, -330], 'encosto', 70)}
      {[-1, 1].map((s) => cushion([200, 480, 850], [s * 960, 340, 0], `braco${s}`, 60))}
      {[-1, 1].map((s) => cushion([830, 150, 640], [s * 425, 400, 70], `assento${s}`, 60))}
      {[-1, 1].map((s) => cushion([800, 380, 170], [s * 425, 640, -190], `almofada${s}`, 75))}
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh key={`${x}${z}`} position={[x * 860, 50, z * 340]}>
            <cylinderGeometry args={[22, 15, 100, 20]} />
            <FinishMaterial finish="madeira" color="#8a6a4c" />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Bed({ position, rotation, color = '#8fa5b5' }: Placed & { color?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <Slab
        size={[1440, 260, 1960]}
        position={[0, 170, 0]}
        radius={14}
        finish="madeira"
        color="#c9a27c"
      />
      <Slab
        size={[1500, 1000, 60]}
        position={[0, 500, -1010]}
        radius={20}
        finish="madeira"
        color="#c9a27c"
      />
      <Slab
        size={[1400, 220, 1900]}
        position={[0, 400, 0]}
        radius={60}
        finish="tecido"
        color="#f3f0ea"
      />
      <Slab
        size={[1470, 90, 1330]}
        position={[0, 492, 300]}
        radius={40}
        finish="tecido"
        color={color}
      />
      <Slab
        size={[1470, 60, 260]}
        position={[0, 520, -400]}
        radius={28}
        finish="tecido"
        color="#ece8df"
      />
      {[-1, 1].map((s) => (
        <Slab
          key={s}
          size={[600, 150, 390]}
          position={[s * 335, 580, -700]}
          rotation={[0.25, s * 0.04, 0]}
          radius={70}
          finish="tecido"
          color="#fbfaf6"
        />
      ))}
    </group>
  );
}

export function SideTable({ position, h = 480 }: Placed & { h?: number }) {
  return (
    <group position={position}>
      <Slab
        size={[420, 30, 420]}
        position={[0, h, 0]}
        radius={12}
        finish="madeira"
        color="#c9a27c"
      />
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh key={`${x}${z}`} position={[x * 170, h / 2, z * 170]}>
            <cylinderGeometry args={[16, 11, h, 16]} />
            <FinishMaterial finish="madeira" color="#a57f5c" />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Rug({
  position = [0, 0, 0],
  size: [w, d],
  color = '#c7b8a0',
}: Placed & { size: [number, number]; color?: string }) {
  return (
    <group position={position}>
      <Slab size={[w, 14, d]} position={[0, 7, 0]} radius={6} finish="tecido" color={color} />
      <Slab size={[w - 160, 2, d - 160]} position={[0, 14.4, 0]} finish="tecido" color="#efe7d8" />
    </group>
  );
}

/** Potted plant: arching leaves around a stem. */
export function Plant({ position, h = 900 }: Placed & { h?: number }) {
  const leaves = useRef<InstancedMesh>(null);
  const count = 26;
  const leaf = useDisposable(() => {
    const g = new PlaneGeometry(90, 420, 4, 10);
    const pos = g.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) + 210) / 420;
      const w = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.8;
      const x = pos.getX(i) * w;
      pos.setXYZ(i, x, t * 420 * (1 - 0.32 * t * t), t * t * 260 + Math.abs(x) * 0.35);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const place = useMemo(() => {
    const rnd = seeded(11);
    return Array.from({ length: count }, (_, i) => {
      const o = new Object3D();
      const s = (0.7 + rnd() * 0.6) * (h / 900);
      o.position.set(0, h * 0.42 + rnd() * h * 0.2, 0);
      o.rotation.set(0.15 + rnd() * 0.75, i * 2.4 + rnd() * 0.4, 0, 'YXZ');
      o.scale.set(s, s, s);
      o.updateMatrix();
      return o.matrix;
    });
  }, [h]);
  return (
    <group position={position}>
      <mesh position={[0, h * 0.18, 0]}>
        <cylinderGeometry args={[h * 0.17, h * 0.125, h * 0.36, 40]} />
        <Material color="#d9d4ca" roughness={0.5} />
      </mesh>
      <mesh position={[0, h * 0.352, 0]}>
        <cylinderGeometry args={[h * 0.155, h * 0.155, 12, 32]} />
        <Material color="#3c2c20" roughness={1} />
      </mesh>
      <mesh position={[0, h * 0.45, 0]}>
        <cylinderGeometry args={[10, 14, h * 0.4, 12]} />
        <Material color="#5b4a2c" roughness={0.9} />
      </mesh>
      <instancedMesh
        ref={(m) => {
          leaves.current = m;
          if (!m) return;
          place.forEach((matrix, i) => m.setMatrixAt(i, matrix));
          m.instanceMatrix.needsUpdate = true;
        }}
        args={[leaf, undefined, count]}
      >
        <Material color="#3f6e35" roughness={0.55} side={DoubleSide} />
      </instancedMesh>
    </group>
  );
}

/** Hanging curtain with folds; `wind` (0 to 1) makes its free end sway. */
export function Curtain({
  position,
  size: [w, h],
  wind = 0,
  color = '#ece6da',
}: Placed & { size: [number, number]; wind?: number; color?: string }) {
  const mesh = useRef<Mesh>(null);
  const reduced = useReducedMotion();
  const geometry = useDisposable(() => {
    const g = new PlaneGeometry(w, h, 72, 18).translate(0, -h / 2, 0);
    return realUv(g, [w, h, 0], 60);
  }, [w, h]);
  const shape = (time: number, force: number) => {
    const pos = geometry.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const col = i % 73;
      const row = Math.floor(i / 73) / 18;
      const fold = Math.sin((col / 72) * Math.PI * 2 * 9) * 26 * (0.75 + 0.35 * row);
      const sway =
        row *
        row *
        force *
        (90 + 60 * Math.sin(time * 2.1 + col * 0.07) + 26 * Math.sin(time * 4.7 + col * 0.21));
      pos.setZ(i, fold + sway);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  const last = useRef(-1);
  useFrame(({ clock }) => {
    if (wind <= 0.01 && last.current === 0) return;
    last.current = wind <= 0.01 ? 0 : 1;
    shape(reduced ? 0 : clock.elapsedTime, wind <= 0.01 ? 0 : wind);
  });
  return (
    <group position={position}>
      <mesh position={[0, 12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[11, 11, w + 160, 20]} />
        <Material preset="steel" color="#8c8f93" roughness={0.3} />
      </mesh>
      <mesh ref={mesh} geometry={geometry}>
        <FinishMaterial finish="tecido" color={color} side={DoubleSide} />
      </mesh>
    </group>
  );
}

/** Pendant lamp: cord, metal shade and an LED bulb. `position` is the top of the cord. */
export function Pendant({
  position,
  drop = 700,
  brightness,
  color = '#ffdfae',
  shade = '#2f3437',
  reach = 1700,
  level = 2.4,
}: Placed & {
  position: Vec3;
  drop?: number;
  brightness: number;
  color?: string;
  shade?: string;
  reach?: number;
  level?: number;
}) {
  const cone = useDisposable(
    () =>
      lathe(
        [
          [34, 150],
          [40, 146],
          [70, 110],
          [190, 6],
          [198, 0],
          [192, 0],
          [66, 104],
          [34, 140],
        ],
        64,
      ),
    [],
  );
  const [x, y, z] = position;
  return (
    <group>
      <group position={[x, y, z]}>
        <mesh position={[0, -14, 0]}>
          <cylinderGeometry args={[52, 56, 28, 40]} />
          <Material color={shade} roughness={0.4} metalness={0.4} />
        </mesh>
        <mesh position={[0, -drop / 2, 0]}>
          <cylinderGeometry args={[3.4, 3.4, drop, 10]} />
          <Material preset="rubber" />
        </mesh>
        <mesh geometry={cone} position={[0, -drop - 140, 0]}>
          <Material color={shade} roughness={0.38} metalness={0.4} side={DoubleSide} />
        </mesh>
        <mesh position={[0, -drop - 96, 0]} userData={{ noShadow: true }}>
          <sphereGeometry args={[31, 32, 20]} />
          <Material color="#fbf6ea" roughness={0.4} {...emission(color, brightness, 14)} />
        </mesh>
      </group>
      <LampLight
        position={[x, y - drop - 128, z]}
        brightness={brightness}
        color={color}
        reach={reach}
        level={level}
        halo={520}
      />
    </group>
  );
}

/** Interior door in its frame, closed, facing +z. */
export function Door({ position, rotation, color = '#e9e3d6' }: Placed & { color?: string }) {
  return (
    <group position={position} rotation={rotation}>
      {[-1, 1].map((s) => (
        <Slab
          key={s}
          size={[60, 2140, 60]}
          position={[s * 440, 1070, 0]}
          radius={5}
          color={color}
        />
      ))}
      <Slab size={[940, 60, 60]} position={[0, 2130, 0]} radius={5} color={color} />
      <Slab
        size={[820, 2090, 36]}
        position={[0, 1052, 0]}
        radius={4}
        finish="madeira"
        color="#d8b48f"
        turn
      />
      <mesh position={[340, 1040, 40]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[10, 100, 8, 20]} />
        <Material preset="steel" roughness={0.25} />
      </mesh>
    </group>
  );
}

/**
 * Air pushed by a fan: short streaks that fall under the blades and spread
 * over the floor, or rise in the middle when `flow` is negative.
 */
export function AirFlow({
  position,
  radius,
  height,
  flow,
}: Placed & { position: Vec3; radius: number; height: number; flow: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const count = 90;
  const reduced = useReducedMotion();
  const seeds = useMemo(() => {
    const rnd = seeded(5);
    return Array.from({ length: count }, () => [rnd(), rnd() * Math.PI * 2, 0.4 + rnd() * 0.6]);
  }, []);
  const time = useRef(0);
  const o = useMemo(() => new Object3D(), []);
  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    const speed = reduced ? 0 : flow;
    time.current += Math.min(dt, 0.1) * speed * 0.75;
    const visible = Math.min(1, Math.abs(flow) * 1.6);
    const at = (t: number, a: number, r: number): Vec3 => {
      // Down the column, then out along the floor.
      const fall = Math.min(1, t / 0.68);
      const out = Math.max(0, (t - 0.55) / 0.45);
      const rr = radius * r * (1 + fall * 0.22) + out * out * radius * 1.1;
      return [Math.cos(a) * rr, -height * fall * (2 - fall) * 0.98, Math.sin(a) * rr];
    };
    seeds.forEach(([s, a, r], i) => {
      const t = (((s! + time.current) % 1) + 1) % 1;
      const p = at(t, a!, r!);
      const q = at(Math.min(1, t + 0.03), a!, r!);
      o.position.set(...p);
      o.lookAt(q[0] + position[0], q[1] + position[1], q[2] + position[2]);
      const size = visible * Math.sin(Math.PI * t);
      o.scale.set(size, size, size * 1.2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={mesh}
      position={position}
      args={[undefined, undefined, count]}
      frustumCulled={false}
      userData={{ noShadow: true }}
    >
      <boxGeometry args={[7, 7, 150]} />
      <meshBasicMaterial color="#5aa9e6" transparent opacity={0.5} depthWrite={false} />
    </instancedMesh>
  );
}

/** Surface conduit from a box to another, with its clips: shows the path of the wires. */
export function Conduit({ points }: { points: Vec3[] }) {
  return (
    <Wire
      points={points}
      radius={11}
      bend={60}
      radial={14}
      material={{ preset: 'absWhite', color: '#dcdedd', roughness: 0.5 }}
    />
  );
}
