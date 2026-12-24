/**
 * Pieces repeated in the M23 circuits: the sound selector of a source, and the
 * monitor (a power amplifier and a loudspeaker) that lets the student hear a
 * node.
 */
import type { ElementDoc } from '../../engine/contract';

export const SOM = {
  param: 'signal',
  label: 'Som',
  kind: 'select' as const,
  options: [
    { value: 'tom', label: 'Tom puro' },
    { value: 'melodia', label: 'Melodia' },
    { value: 'voz', label: 'Voz (a, e, i, o, u)' },
    { value: 'bateria', label: 'Bateria' },
  ],
};

/** Amplifier with its input at (x, y), driving a loudspeaker 6 units to the right. */
export function monitor(x: number, y: number, gain = 1): ElementDoc[] {
  return [
    {
      id: 'AP1',
      type: 'power-amp',
      at: [x + 3, y],
      label: 'Amplificador',
      params: { gain, vcc: 18 },
    },
    {
      id: 'WM',
      type: 'wire',
      points: [
        [x + 6, y],
        [x + 10, y],
      ],
    },
    {
      id: 'LS1',
      type: 'loudspeaker',
      a: [x + 10, y],
      b: [x + 10, y + 8],
      label: 'Alto-falante',
      params: { impedance: 8, power: 10 },
    },
    { id: 'GA', type: 'ground', at: [x + 3, y + 3] },
    { id: 'GS', type: 'ground', at: [x + 10, y + 8] },
  ];
}
