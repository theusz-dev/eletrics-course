/** Currents along the wires of a circuit, shared by the schematic and the 3D bench. */
import type { SimFrame } from '../../engine/contract';
import type { FlowPath } from './model';

/** Currents below 1 µA (leakage of an open switch, solver residue) show no dots. */
export const MIN_FLOW = 1e-6;

export function flowCurrent(f: FlowPath, frame: SimFrame, segCurrent: Float64Array): number {
  if (f.kind === 'segment') return segCurrent[f.index]!;
  // Current entering the part through a pin: a→b inside a two-terminal part.
  const i = frame.readouts[`${f.id}.pin.${f.kind === 'element' ? 'a' : f.pin}`];
  return typeof i === 'number' ? i : 0;
}

export function pinCurrentFrom(frame: SimFrame) {
  return (element: string, pin: string): number => {
    const i = frame.readouts[`${element}.pin.${pin}`];
    return typeof i === 'number' ? i : Number.NaN;
  };
}
