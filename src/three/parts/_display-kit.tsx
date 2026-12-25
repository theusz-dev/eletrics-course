/**
 * Shared pieces of the magnified display models (lcd-pixel, oled-pixel,
 * e-paper): flat layers, thin films and the light that leaves a subpixel.
 * Sizes are a diagram, in millimetres of the model: a real pixel is a
 * fraction of a millimetre wide and the layers are micrometres thick.
 */
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, Quaternion, Vector3, type BufferGeometry, type InstancedMesh } from 'three';
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import type { Vec3 } from '../types';

/** Light of a subpixel (0 to 1) clamped and finite. */
export const level = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 1) : fallback;
};

/** A flat box from y0 to y1 centred on x/z. */
export function Slab({
  size,
  y0,
  y1,
  x = 0,
  z = 0,
  color,
  opacity = 1,
  roughness = 0.4,
  metalness = 0,
  glow,
}: {
  size: [number, number];
  y0: number;
  y1: number;
  x?: number;
  z?: number;
  color: string;
  opacity?: number;
  roughness?: number;
  metalness?: number;
  /** Emissive colour and brightness (0..1+). */
  glow?: [string, number];
}) {
  const h = Math.max(y1 - y0, 0.05);
  const clear = opacity < 1;
  const e = glow ? emission(glow[0], glow[1]) : undefined;
  return (
    <mesh
      position={[x, (y0 + y1) / 2, z]}
      castShadow={!clear}
      receiveShadow={!clear}
      userData={clear ? { noShadow: true } : undefined}
      renderOrder={clear ? 4 : 0}
    >
      <boxGeometry args={[size[0], h, size[1]]} />
      <Material
        color={color}
        roughness={roughness}
        metalness={metalness}
        transparent={clear}
        opacity={opacity}
        depthWrite={!clear}
        {...e}
      />
    </mesh>
  );
}

/** A soft column of coloured light leaving a subpixel upwards. */
export function LightColumn({
  x,
  z = 0,
  y,
  size,
  height,
  color,
  amount,
}: {
  x: number;
  z?: number;
  y: number;
  size: [number, number];
  height: number;
  color: string;
  amount: number;
}) {
  if (amount <= 0.01) return null;
  return (
    <group>
      <mesh position={[x, y + 0.15, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
        <planeGeometry args={size} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.35 + 0.65 * amount}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[x, y + height / 2, z]} renderOrder={6} userData={{ noShadow: true }}>
        <boxGeometry args={[size[0], height, size[1]]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.07 * amount}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

const UP = new Vector3(0, 1, 0);

/**
 * Many copies of one geometry, each at a position and pointing its +Y axis
 * along a direction, with a scale. Rebuilt when `key` changes.
 */
export function Instances({
  geometry,
  items,
  color,
  roughness = 0.4,
  opacity = 1,
  emissive,
}: {
  geometry: BufferGeometry;
  items: { at: Vec3; dir?: Vec3; scale?: number }[];
  color: string;
  roughness?: number;
  opacity?: number;
  emissive?: number;
}) {
  const ref = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const q = new Quaternion();
    const d = new Vector3();
    items.forEach((it, i) => {
      dummy.position.set(...it.at);
      if (it.dir) {
        d.set(...it.dir).normalize();
        q.setFromUnitVectors(UP, d);
        dummy.quaternion.copy(q);
      } else dummy.quaternion.identity();
      dummy.scale.setScalar(it.scale ?? 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
  });
  const clear = opacity < 1;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined, Math.max(items.length, 1)]}
      frustumCulled={false}
      castShadow={!clear}
      renderOrder={clear ? 3 : 0}
    >
      <Material
        color={color}
        roughness={roughness}
        transparent={clear}
        opacity={opacity}
        depthWrite={!clear}
        emissive={emissive ? color : undefined}
        emissiveIntensity={emissive}
      />
    </instancedMesh>
  );
}
