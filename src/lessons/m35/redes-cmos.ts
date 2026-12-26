/**
 * Lesson 35.10: build a two-input CMOS gate. The pull-up network (two
 * P-channel transistors, on when their input is 0) connects the output to
 * VDD; the pull-down network (two N-channel, on when their input is 1)
 * connects it to ground. Each network is the two transistors in series or in
 * parallel. For every input combination the output is 1, 0, a short (both
 * networks on) or floating (neither).
 */

export type Joint = 'serie' | 'paralelo';
export type Output = 0 | 1 | 'curto' | 'solta';

export interface Gate {
  up: Joint;
  down: Joint;
}

export const INPUTS: [0 | 1, 0 | 1][] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];

const conducts = (joint: Joint, a: boolean, b: boolean) => (joint === 'serie' ? a && b : a || b);

export function evaluate(gate: Gate, a: 0 | 1, b: 0 | 1): Output {
  const up = conducts(gate.up, a === 0, b === 0);
  const down = conducts(gate.down, a === 1, b === 1);
  if (up && down) return 'curto';
  if (!up && !down) return 'solta';
  return up ? 1 : 0;
}

export const truthTable = (gate: Gate) => INPUTS.map(([a, b]) => evaluate(gate, a, b));

/** Name of the gate a valid combination makes, or null. */
export function gateName(gate: Gate): 'NAND' | 'NOR' | null {
  const t = truthTable(gate).join('');
  if (t === '1110') return 'NAND';
  if (t === '1000') return 'NOR';
  return null;
}

export const TARGETS = {
  NAND: [1, 1, 1, 0] as Output[],
  NOR: [1, 0, 0, 0] as Output[],
};
