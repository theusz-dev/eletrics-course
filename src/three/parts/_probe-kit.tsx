/**
 * The multimeter in use: standing on the bench with both leads plugged in
 * and the probe tips resting on the points being measured. When a point
 * changes, the probe lifts, travels and lands, as a hand would do it.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { easeInOut, useReducedMotion } from '../core/motion';
import { useNextFrame } from '../core/pace';
import Multimeter, {
  TestLead,
  multimeterJackMouth,
  type MultimeterProps,
} from '../instruments/multimeter';
import type { Vec3 } from '../types';

const MOVE_SECONDS = 0.55;

/** A point that travels in an arc of height `lift` whenever `target` changes. */
export function useProbePoint(target: Vec3, lift: number): Vec3 {
  const [point, setPoint] = useState<Vec3>(target);
  const reduced = useReducedMotion();
  const invalidate = useThree((s) => s.invalidate);
  const nextFrame = useNextFrame();
  const move = useRef({ from: target, to: target, t: 1 });
  const key = target.join();
  useEffect(() => {
    const m = move.current;
    if (m.to.join() === key) return;
    move.current = { from: point, to: target, t: 0 };
    invalidate();
    // The move starts from wherever the probe is now.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, invalidate]);
  useFrame((_, dt) => {
    const m = move.current;
    if (m.t >= 1) return;
    m.t = reduced ? 1 : Math.min(1, m.t + Math.min(dt, 0.1) / MOVE_SECONDS);
    const f = easeInOut(m.t);
    const hop = Math.sin(Math.PI * f) * lift;
    setPoint([
      m.from[0] + (m.to[0] - m.from[0]) * f,
      m.from[1] + (m.to[1] - m.from[1]) * f + hop,
      m.from[2] + (m.to[2] - m.from[2]) * f,
    ]);
    nextFrame();
  });
  return point;
}

export interface MeterInUseProps extends Omit<MultimeterProps, 'leads'> {
  /** Base of the meter and its rotation (Euler, XYZ). */
  position: Vec3;
  rotation?: Vec3;
  /** Where each tip rests; without it the lead lies next to the meter. */
  red: Vec3 | null;
  black: Vec3 | null;
  /** Direction each tip points to (down and away from the hand). */
  redAim?: Vec3;
  blackAim?: Vec3;
  /** Height of the bench top (mm), for the cables. */
  floor?: number;
}

function toScene(position: Vec3, rotation: Vec3) {
  const q = new Quaternion().setFromEuler(new Euler(...rotation));
  const m = new Matrix4().compose(new Vector3(...position), q, new Vector3(1, 1, 1));
  return (jack: 'COM' | 'VΩ' | 'mA' | '10A') => {
    const { position: p, direction: d } = multimeterJackMouth(jack);
    return {
      position: new Vector3(...p).applyMatrix4(m).toArray() as Vec3,
      direction: new Vector3(...d).applyQuaternion(q).toArray() as Vec3,
    };
  };
}

export function MeterInUse({
  position,
  rotation = [-0.5, 0, 0],
  red,
  black,
  redAim = [-0.35, -1, -0.3],
  blackAim = [0.35, -1, -0.3],
  floor = 0,
  ...meter
}: MeterInUseProps) {
  const jack = toScene(position, rotation);
  const rest = (dx: number): Vec3 => [position[0] - 150 + dx, floor + 9, position[2] + 175];
  const redTip = useProbePoint(red ?? rest(0), 26);
  const blackTip = useProbePoint(black ?? rest(22), 26);
  const lead = (
    color: 'vermelho' | 'preto',
    from: ReturnType<typeof jack>,
    tip: Vec3,
    aim: Vec3,
    resting: boolean,
    side: number,
  ) => {
    const dir: Vec3 = resting ? [-1, 0, 0.05] : aim;
    const len = Math.hypot(...dir);
    const rear = tip.map((v, i) => v - (dir[i]! / len) * 150) as Vec3;
    const start = from.position;
    // The cable leaves the plug, sags to the bench and comes up behind the hand.
    const via: Vec3[] = [
      [start[0] + side * 6, floor + 16, start[2] + 78],
      [
        start[0] * 0.55 + rear[0] * 0.45 + side * 10,
        floor + 5 + Math.max(0, rear[1] - floor) * 0.12,
        Math.max(start[2], rear[2]) + 88 + side * 9,
      ],
    ];
    return <TestLead color={color} plug={from} probe={{ tip, direction: dir }} via={via} />;
  };
  return (
    <group>
      <group position={position} rotation={rotation}>
        <Multimeter {...meter} leads="nenhuma" />
      </group>
      {lead('vermelho', jack(meter.redJack ?? 'VΩ'), redTip, redAim, !red, 1)}
      {lead('preto', jack('COM'), blackTip, blackAim, !black, -1)}
    </group>
  );
}
