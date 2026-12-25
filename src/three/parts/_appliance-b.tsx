/**
 * Building blocks shared by the kitchen appliances (refrigerator, microwave
 * oven): refrigerant pulses along a pipe with a colour that changes on the
 * way, boxes placed by their corners and straight rods between two points.
 * Private to `parts/`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  Object3D,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from 'three';
import { useReducedMotion } from '../core/motion';
import { useView } from '../core/view';
import { roundedPath } from '../shapes/geometry';
import type { Vec3 } from '../types';

/** A plain box from its minimum and maximum corners. */
export function boxBetween(min: Vec3, max: Vec3): BufferGeometry {
  return new BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]).translate(
    (min[0] + max[0]) / 2,
    (min[1] + max[1]) / 2,
    (min[2] + max[2]) / 2,
  );
}

const UP = new Vector3(0, 1, 0);

/** A straight round rod between two points. */
export function rod(a: Vec3, b: Vec3, radius: number, radial = 8, open = false): BufferGeometry {
  const from = new Vector3(...a);
  const dir = new Vector3(...b).sub(from);
  const length = dir.length();
  const mid = from.clone().addScaledVector(dir, 0.5);
  return new CylinderGeometry(radius, radius, length, radial, 1, open)
    .applyQuaternion(new Quaternion().setFromUnitVectors(UP, dir.normalize()))
    .translate(mid.x, mid.y, mid.z);
}

export interface PulseFlowProps {
  /** Corners of the pipe (mm), in the direction of the flow. */
  points: Vec3[];
  bend?: number;
  /** Colour along the pipe: [fraction of the length, colour]. */
  colors: [number, string][];
  radius: number;
  spacing: number;
  /** Speed (mm/s). */
  speed: number;
  active: boolean;
  /** Seen through whatever covers the pipe. */
  xray?: boolean;
  clip?: boolean;
}

/** Beads running inside a pipe, tinted by where they are (hot side, cold side). */
export function PulseFlow({
  points,
  bend = 8,
  colors,
  radius,
  spacing,
  speed,
  active,
  xray = false,
  clip = false,
}: PulseFlowProps) {
  const { cutaway, cutPlanes } = useView();
  const reduced = useReducedMotion();
  const key = JSON.stringify([points, bend, colors, spacing]);
  const path = useMemo(() => {
    const curve = roundedPath(points, bend);
    const length = curve.getLength();
    const samples = Math.min(1200, Math.max(32, Math.ceil(length / 6)));
    const table = curve.getSpacedPoints(samples);
    const tints = table.map((_, i) => {
      const f = i / samples;
      const next = colors.findIndex(([at]) => at >= f);
      if (next === 0) return new Color(colors[0]![1]);
      const b = colors[next === -1 ? colors.length - 1 : next]!;
      const a = colors[next === -1 ? colors.length - 1 : next - 1]!;
      const k = b[0] > a[0] ? (f - a[0]) / (b[0] - a[0]) : 0;
      return new Color(a[1]).lerp(new Color(b[1]), k);
    });
    return { length, samples, table, tints, count: Math.max(1, Math.floor(length / spacing)) };
    // `key` stands for the path inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const geometry = useMemo(() => new IcosahedronGeometry(1, 0), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const mesh = useRef<InstancedMesh>(null);
  const phase = useRef(0);
  const dummy = useMemo(() => new Object3D(), []);

  const place = () => {
    const m = mesh.current;
    if (!m) return;
    const step = path.length / path.count;
    for (let i = 0; i < path.count; i++) {
      const f = (((phase.current % step) + i * step) / path.length) * path.samples;
      const j = Math.min(Math.floor(f), path.samples - 1);
      dummy.position.lerpVectors(path.table[j]!, path.table[j + 1]!, f - j);
      dummy.scale.setScalar(radius);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, path.tints[j]!);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  useLayoutEffect(place);
  useFrame(({ invalidate }, dt) => {
    if (!active) return;
    phase.current += speed * (reduced ? 0.25 : 1) * Math.min(dt, 0.05);
    place();
    invalidate();
  });

  if (!active) return null;
  return (
    <instancedMesh
      key={path.count}
      ref={mesh}
      args={[geometry, undefined, path.count]}
      frustumCulled={false}
      renderOrder={xray ? 20 : 5}
      userData={{ noShadow: true }}
    >
      <meshBasicMaterial
        toneMapped={false}
        depthTest={!xray}
        transparent={xray}
        opacity={xray ? (cutaway ? 0.55 : 0.9) : 1}
        clippingPlanes={clip && cutaway ? cutPlanes : null}
      />
    </instancedMesh>
  );
}
