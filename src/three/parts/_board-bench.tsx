/**
 * What the bench puts on a circuit board: a lit outline around the block in
 * focus, and the two test leads resting on the points being measured. The
 * leads come from outside the picture, so they do not count for the framing.
 */
import { useMemo } from 'react';
import { Path, PlaneGeometry, Shape, ShapeGeometry } from 'three';
import { TestLead } from '../instruments/multimeter';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { Vec3 } from '../types';
import { Plug, PLUG_L } from './_dupont';
import { useProbePoint } from './_probe-kit';
import { mergeAll } from './_semi-geometry';

export interface Ring {
  /** Centre, on the surface of the board. */
  at: Vec3;
  w: number;
  d: number;
}

/** Lit outlines around what is in focus; everything keeps its real color. */
export function FocusRings({ rings, line = 0.55 }: { rings: Ring[]; line?: number }) {
  const geometry = useDisposable(
    () =>
      mergeAll(
        rings.length
          ? rings.map(({ at, w, d }) => {
              const r = Math.min(2, w / 3, d / 3);
              const shape = new Shape();
              outline(shape, w, d, r);
              const hole = new Path();
              outline(hole, w - 2 * line, d - 2 * line, Math.max(r - line, 0.1));
              shape.holes.push(hole);
              return new ShapeGeometry(shape, 12).rotateX(-Math.PI / 2).translate(...at);
            })
          : [new PlaneGeometry(0.001, 0.001)],
      ),
    [JSON.stringify(rings), line],
  );
  if (!rings.length) return null;
  return (
    <mesh geometry={geometry} userData={{ noShadow: true }}>
      <Material color="#ffb020" roughness={0.5} emissive="#ffb020" emissiveIntensity={1.6} />
    </mesh>
  );
}

function outline(path: Path, w: number, d: number, r: number) {
  const x = w / 2;
  const y = d / 2;
  path.moveTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  path.absarc(x - r, -y + r, r, Math.PI * 1.5, Math.PI * 2, false);
  path.closePath();
}

/** Fine-point probes, the kind sold for SMD work: the bench lead at this scale. */
const FINE = 0.4;

/** Red lead on the point, black lead on the ground; they travel when the point changes. */
export function BoardProbes({
  red,
  black,
  redAim = [-0.22, -1, 0.85],
  blackAim = [0.62, -1, -0.5],
}: {
  red: Vec3;
  black: Vec3;
  redAim?: Vec3;
  blackAim?: Vec3;
}) {
  const r = useProbePoint(red, 9);
  const b = useProbePoint(black, 9);
  const lead = (color: 'vermelho' | 'preto', tip: Vec3, aim: Vec3) => {
    const len = Math.hypot(...aim);
    const rear = aim.map((v) => (-v / len) * 300) as Vec3;
    return (
      <group position={tip} scale={FINE}>
        <TestLead
          color={color}
          probe={{ tip: [0, 0, 0], direction: aim }}
          plug={{ position: [rear[0], rear[1] + 60, rear[2]], direction: [0, 1, 0] }}
        />
      </group>
    );
  };
  return (
    <group userData={{ noFrame: true }}>
      {lead('vermelho', r, redAim)}
      {lead('preto', b, blackAim)}
    </group>
  );
}

/** Jumper housings on a pin header, with the wires leaving together towards `to`. */
export function HeaderCable({ pins, colors, to }: { pins: Vec3[]; colors: string[]; to: Vec3 }) {
  return (
    <group>
      {pins.map((at) => (
        <Plug key={at.join()} at={at} />
      ))}
      <group userData={{ noFrame: true }}>
        {pins.map((at, i) => (
          <CableWire key={at.join()} from={at} to={to} index={i} color={colors[i] ?? '#333333'} />
        ))}
      </group>
    </group>
  );
}

function CableWire({
  from,
  to,
  index,
  color,
}: {
  from: Vec3;
  to: Vec3;
  index: number;
  color: string;
}) {
  const points = useMemo<Vec3[]>(() => {
    const [x, y, z] = from;
    const top = y + PLUG_L;
    const spread = index * 1.5;
    return [
      [x, top, z],
      [x, top + 4, z],
      [x + (to[0] - x) * 0.3, top + 11 + spread, z + (to[2] - z) * 0.15],
      [x + (to[0] - x) * 0.7, top * 0.6 + to[1] * 0.4 + 5, z + (to[2] - z) * 0.6 + spread],
      [to[0], to[1], to[2] + spread],
    ];
  }, [from, to, index]);
  return <Wire points={points} radius={0.65} smooth material={{ preset: 'pvc', color }} />;
}
