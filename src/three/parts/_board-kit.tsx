/**
 * Breadboard scenes of modules 9 and 11: a half board with a small supply
 * behind it feeding the top rails, and helpers to seat bent resistors and to
 * reach the rails. Private to `parts/`.
 */
import type { ReactNode } from 'react';
import { Wire } from '../shapes/Wire';
import type { Vec3 } from '../types';
import Breadboard, { breadboardHole, type BreadboardRail } from './breadboard';
import { RigidJumperRun, type JumperColor } from './jumper-wire';
import Resistor from './resistor';
import { SUPPLY_POSTS, SmallSupply } from './_lesson-scene-kit';

/** Top of the board (mm). */
export const BOARD_TOP = 8.5;

export const hole = (row: string, column: number): Vec3 => breadboardHole('meia', row, column);

/** The rail hole nearest to a given x. */
export function railHole(rail: BreadboardRail, x: number): Vec3 {
  let best = hole(rail, 1);
  for (let k = 2; k <= 25; k++) {
    const h = hole(rail, k);
    if (Math.abs(h[0] - x) < Math.abs(best[0] - x)) best = h;
  }
  return best;
}

/** Hole spacing of an axial resistor with bent leads, by rated power. */
export function resistorPitch(watts: number): number {
  if (watts <= 0.125) return 3;
  if (watts <= 0.25) return 4;
  if (watts <= 0.5) return 5;
  return watts <= 1 ? 6 : 8;
}

/** Resistor lying in `row`, its right lead in column `end`. */
export function BoardResistor({
  ohms,
  watts = 0.25,
  row,
  end,
}: {
  ohms: number;
  watts?: number;
  row: string;
  end: number;
}) {
  const a = hole(row, end - resistorPitch(watts));
  const b = hole(row, end);
  return (
    <group position={[(a[0] + b[0]) / 2, BOARD_TOP - 5, a[2]]}>
      <Resistor ohms={ohms} watts={watts} leads="dobrados" leadDrop={watts > 0.5 ? 8.5 : 7} />
    </group>
  );
}

/** Pre-bent jumper from a hole to the nearest hole of a rail. */
export function RailJumper({
  row,
  column,
  rail,
}: {
  row: string;
  column: number;
  rail: BreadboardRail;
}) {
  const from = hole(row, column);
  return (
    <RigidJumperRun
      from={from}
      to={railHole(rail, from[0])}
      color={rail.endsWith('+') ? 'vermelho' : 'preto'}
    />
  );
}

export function RowJumper({
  row,
  from,
  to,
  color,
}: {
  row: string;
  from: number;
  to: number;
  color: JumperColor;
}) {
  return <RigidJumperRun from={hole(row, from)} to={hole(row, to)} color={color} />;
}

/** Half board with the supply behind it, wired to the top rails. */
export function PoweredBoard({ volts, children }: { volts: string; children: ReactNode }) {
  const at: Vec3 = [-8, 0, -58];
  const s = 0.62;
  const lead = (k: 'pos' | 'neg'): Vec3[] => {
    const q = SUPPLY_POSTS[k];
    const x = at[0] + q[0] * s;
    const y = q[1] * s;
    const z = at[2] + q[2] * s;
    const rail = railHole(k === 'pos' ? 'top+' : 'top-', x);
    return [
      [x, y, z],
      [x, y, z + 7],
      [rail[0], 19, rail[2] - 5],
      [rail[0], 16, rail[2]],
      [rail[0], 5, rail[2]],
    ];
  };
  return (
    <group>
      <Breadboard variant="meia" />
      <group position={at} scale={s}>
        <SmallSupply text={volts} />
      </group>
      <Wire
        points={lead('pos')}
        radius={0.9}
        bend={5}
        radial={14}
        material={{ preset: 'pvc', color: '#c21f1b' }}
      />
      <Wire
        points={lead('neg')}
        radius={0.9}
        bend={5}
        radial={14}
        material={{ preset: 'pvc', color: '#1c1c1e' }}
      />
      {children}
    </group>
  );
}
