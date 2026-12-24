import { defineCircuit } from '../../engine';
import { SOM } from './comum';

/** 23.8: one loudspeaker, plus one in series (S1) and one in parallel (S2). */
export default defineCircuit({
  id: 'm23/associacao-de-alto-falantes',
  title: 'Alto-falantes em série e em paralelo',
  description:
    'Um amplificador de potência alimenta um alto-falante de 8 Ω. Em série com ele há um segundo, que começa em curto por uma chave fechada. Uma outra chave liga um terceiro alto-falante de 8 Ω em paralelo com o conjunto. Com as chaves dá para ver como a potência e a corrente mudam com a impedância total.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    {
      id: 'V1',
      type: 'audio-source',
      a: [0, 6],
      b: [0, 14],
      label: 'Música',
      params: { signal: 'tom', amplitude: 0.5, frequency: 440 },
      control: [
        SOM,
        {
          param: 'amplitude',
          label: 'Volume (pico)',
          kind: 'slider',
          min: 0.1,
          max: 1,
          step: 0.05,
          unit: 'V',
        },
      ],
    },
    { id: 'G89', type: 'ground', at: [0, 14] },
    {
      id: 'W90',
      type: 'wire',
      points: [
        [0, 6],
        [5, 6],
      ],
    },
    {
      id: 'AP1',
      type: 'power-amp',
      at: [8, 6],
      label: 'Amplificador',
      params: { gain: 6, vcc: 18 },
    },
    { id: 'G91', type: 'ground', at: [8, 9] },
    {
      id: 'W92',
      type: 'wire',
      points: [
        [11, 6],
        [16, 6],
        [26, 6],
      ],
    },
    {
      id: 'LS1',
      type: 'loudspeaker',
      a: [16, 6],
      b: [16, 14],
      label: 'A',
      params: { impedance: 8, power: 10 },
    },
    {
      id: 'LS2',
      type: 'loudspeaker',
      a: [16, 14],
      b: [16, 22],
      label: 'B',
      params: { impedance: 8, power: 10 },
    },
    { id: 'G93', type: 'ground', at: [16, 22] },
    {
      id: 'S1',
      type: 'switch',
      a: [20, 14],
      b: [20, 22],
      label: 'S1',
      params: { closed: true },
      control: { param: 'closed', label: 'Sem o alto-falante B (B em curto)', kind: 'toggle' },
    },
    {
      id: 'W94',
      type: 'wire',
      points: [
        [16, 14],
        [20, 14],
      ],
    },
    { id: 'G95', type: 'ground', at: [20, 22] },
    {
      id: 'S2',
      type: 'switch',
      a: [26, 6],
      b: [26, 14],
      label: 'S2',
      params: { closed: false },
      control: { param: 'closed', label: 'Ligar C em paralelo', kind: 'toggle' },
    },
    {
      id: 'LS3',
      type: 'loudspeaker',
      a: [26, 14],
      b: [26, 22],
      label: 'C',
      params: { impedance: 8, power: 10 },
    },
    { id: 'G96', type: 'ground', at: [26, 22] },
  ],
  probes: [
    { id: 'VOUT', kind: 'voltage', plus: 'AP1.out', minus: 'GND', label: 'Saída' },
    { id: 'IOUT', kind: 'current', element: 'LS1', label: 'Corrente em A' },
  ],
  goals: [
    {
      id: 'paralelo',
      description:
        'Ligue C em paralelo com A: o amplificador passa a fornecer o dobro da corrente.',
      check: { readout: 'LS3.averagePower', op: '>', value: 0.3 },
      solution: { 'S2.closed': true },
      at: 0.3,
    },
  ],
});
