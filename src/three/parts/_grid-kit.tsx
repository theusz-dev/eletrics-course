/**
 * Shared pieces of the power grid models of module 36: steel lattices built
 * from struts merged into one mesh (a tower stays a single draw call),
 * strings of glass insulator discs and overhead conductors that sag.
 * Everything in the units of the model that uses it.
 */
import {
  BufferGeometry,
  CylinderGeometry,
  LatheGeometry,
  Quaternion,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { Vec3 } from '../types';

export type Segment = [Vec3, Vec3];

const UP = new Vector3(0, 1, 0);

/** One geometry with a thin cylinder along each segment. */
export function strutsGeometry(segments: Segment[], radius: number, sides = 5): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const [a, b] of segments) {
    const va = new Vector3(...a);
    const vb = new Vector3(...b);
    const dir = vb.clone().sub(va);
    const length = dir.length();
    if (length < 1e-6) continue;
    const g = new CylinderGeometry(radius, radius, length, sides, 1, true);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, dir.normalize()));
    const mid = va.add(vb).multiplyScalar(0.5);
    g.translate(mid.x, mid.y, mid.z);
    parts.push(g);
  }
  const merged = mergeGeometries(parts) ?? new BufferGeometry();
  for (const g of parts) g.dispose();
  return merged;
}

/** Bracing of a four-sided tapering section, X on every face, panel by panel. */
export function towerBody(
  /** Half widths and heights of the panel corners, from the bottom up. */
  levels: { half: number; y: number }[],
): Segment[] {
  const out: Segment[] = [];
  const corners = (half: number, y: number): Vec3[] => [
    [-half, y, -half],
    [half, y, -half],
    [half, y, half],
    [-half, y, half],
  ];
  for (let i = 0; i < levels.length - 1; i++) {
    const lo = corners(levels[i]!.half, levels[i]!.y);
    const hi = corners(levels[i + 1]!.half, levels[i + 1]!.y);
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      out.push([lo[k]!, hi[k]!]);
      out.push([lo[k]!, hi[n]!]);
      out.push([lo[n]!, hi[k]!]);
      out.push([hi[k]!, hi[n]!]);
    }
  }
  return out;
}

/** A horizontal box truss along x, from x0 to x1, centred on y and z. */
export function crossArm(x0: number, x1: number, y: number, depth: number, height: number) {
  const out: Segment[] = [];
  const panels = Math.max(2, Math.round(Math.abs(x1 - x0) / (depth * 1.2)));
  const z = depth / 2;
  for (let i = 0; i <= panels; i++) {
    const x = x0 + ((x1 - x0) * i) / panels;
    out.push([
      [x, y, -z],
      [x, y, z],
    ]);
    out.push([
      [x, y, -z],
      [x, y + height, 0],
    ]);
    out.push([
      [x, y, z],
      [x, y + height, 0],
    ]);
    if (i === panels) break;
    const xn = x0 + ((x1 - x0) * (i + 1)) / panels;
    out.push([
      [x, y, -z],
      [xn, y, -z],
    ]);
    out.push([
      [x, y, z],
      [xn, y, z],
    ]);
    out.push([
      [x, y + height, 0],
      [xn, y + height, 0],
    ]);
    out.push([
      [x, y, -z],
      [xn, y, z],
    ]);
  }
  return out;
}

export function Lattice({
  segments,
  radius,
  color,
}: {
  segments: Segment[];
  radius: number;
  color?: string;
}) {
  const geometry = useDisposable(() => strutsGeometry(segments, radius), [segments, radius]);
  return (
    <mesh geometry={geometry}>
      <Material preset="zinc" color={color} roughness={0.55} />
    </mesh>
  );
}

/** Profile of one glass disc of a suspension insulator, radius r, as a lathe. */
function discProfile(r: number): Vector2[] {
  return [
    [0.001, 0.32],
    [r * 0.22, 0.32],
    [r * 0.3, 0.2],
    [r * 0.95, 0.04],
    [r, 0],
    [r * 0.9, -0.02],
    [r * 0.6, -0.04],
    [r * 0.55, -0.12],
    [r * 0.45, -0.1],
    [r * 0.35, -0.05],
    [r * 0.22, -0.08],
    [0.001, -0.08],
  ].map(([x, y]) => new Vector2(x!, y! * r));
}

export interface InsulatorStringProps {
  /** Point where the string hangs (top). */
  at: Vec3;
  discs: number;
  /** Disc radius and pitch between discs. */
  radius: number;
  pitch: number;
  /** Glass (green) or polymer (grey sheds). */
  kind?: 'vidro' | 'polimerico';
}

/** A vertical string of discs, hanging down from `at`. Returns nothing else. */
export function InsulatorString({
  at,
  discs,
  radius,
  pitch,
  kind = 'vidro',
}: InsulatorStringProps) {
  const geometry = useDisposable(() => {
    const parts: BufferGeometry[] = [];
    for (let i = 0; i < discs; i++) {
      const g = new LatheGeometry(discProfile(radius), 16);
      g.translate(0, -pitch * (i + 0.6), 0);
      parts.push(g);
    }
    const m = mergeGeometries(parts) ?? new BufferGeometry();
    for (const g of parts) g.dispose();
    return m;
  }, [discs, radius, pitch]);
  const length = pitch * discs + pitch * 0.4;
  return (
    <group position={at}>
      <mesh position={[0, -length / 2, 0]}>
        <cylinderGeometry args={[radius * 0.12, radius * 0.12, length, 8]} />
        <Material preset="zinc" />
      </mesh>
      <mesh geometry={geometry}>
        {kind === 'vidro' ? (
          <Material color="#5d8f7c" roughness={0.08} metalness={0} clearcoat={1} />
        ) : (
          <Material preset="siliconeRubber" color="#9aa0a3" />
        )}
      </mesh>
    </group>
  );
}

export const stringLength = (discs: number, pitch: number) => pitch * discs + pitch * 0.4;

/**
 * Sub-conductors of a bundle hanging from a point, leaving along z on both
 * sides with a parabolic sag (`sag` at `reach`).
 */
export function Bundle({
  at,
  n,
  spacing,
  radius,
  reach,
  sag,
}: {
  at: Vec3;
  n: number;
  spacing: number;
  radius: number;
  reach: number;
  sag: number;
}) {
  const offsets: [number, number][] =
    n === 1
      ? [[0, 0]]
      : Array.from({ length: n }, (_, k) => {
          const a = (2 * Math.PI * k) / n + Math.PI / n;
          const r = spacing / (2 * Math.sin(Math.PI / n));
          return [Math.cos(a) * r, Math.sin(a) * r];
        });
  return (
    <group position={at}>
      {offsets.map(([dx, dy], k) => {
        const pts: Vec3[] = Array.from({ length: 9 }, (_, i) => {
          const z = -reach + (2 * reach * i) / 8;
          return [dx, dy - sag * (z / reach) ** 2, z];
        });
        return (
          <Wire key={k} points={pts} radius={radius} smooth material={{ preset: 'aluminum' }} />
        );
      })}
      {n > 1 && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[spacing / (2 * Math.sin(Math.PI / n)), radius * 0.8, 4, 12]} />
          <Material preset="aluminum" />
        </mesh>
      )}
    </group>
  );
}
