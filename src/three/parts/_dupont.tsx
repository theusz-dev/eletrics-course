/**
 * Dupont jumpers: the 2,54 mm housing standing on a pin or hole, and a lead
 * with one at each end that arches over the bench.
 */
import { useMemo } from 'react';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { Vec3 } from '../types';

export const PLUG_L = 12;

/** Dupont housing over a pin or hole, standing. */
export function Plug({ at: [x, y, z], color = '#1b1b1d' }: { at: Vec3; color?: string }) {
  return (
    <mesh position={[x, y + PLUG_L / 2, z]}>
      <boxGeometry args={[2.35, PLUG_L, 2.35]} />
      <Material preset="absBlack" color={color} />
    </mesh>
  );
}

export function Lead({
  from,
  to,
  color,
  lift,
}: {
  from: Vec3;
  to: Vec3;
  color: string;
  lift: number;
}) {
  const points = useMemo<Vec3[]>(() => {
    const a: Vec3 = [from[0], from[1] + PLUG_L, from[2]];
    const b: Vec3 = [to[0], to[1] + PLUG_L, to[2]];
    const top = Math.max(a[1], b[1]) + lift;
    return [
      a,
      [a[0], a[1] + 4, a[2]],
      [a[0] + (b[0] - a[0]) * 0.28, top, a[2] + (b[2] - a[2]) * 0.2],
      [a[0] + (b[0] - a[0]) * 0.72, top, a[2] + (b[2] - a[2]) * 0.8],
      [b[0], b[1] + 4, b[2]],
      b,
    ];
  }, [from, to, lift]);
  return (
    <group>
      <Plug at={from} />
      <Plug at={to} />
      <Wire points={points} radius={0.65} smooth material={{ preset: 'pvc', color }} />
    </group>
  );
}
