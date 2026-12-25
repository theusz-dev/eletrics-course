import { defineCircuit } from '../../engine';
import { SOM, monitor } from './comum';

/** 23.2: an op amp as a comparator and, with S1 closing the feedback, a gain of 11. */
export default defineCircuit({
  id: 'm23/comparador-e-amplificador',
  title: 'Do comparador ao amplificador',
  description:
    'Um amplificador operacional alimentado com +12 V e −12 V recebe um tom na entrada não inversora. A chave S1 liga a saída de volta à entrada inversora por um resistor de 100 kΩ, com 10 kΩ para o terra. Com a chave aberta não há realimentação e a saída bate nos dois extremos, como um comparador. Com a chave fechada o circuito vira um amplificador de ganho 11. Um amplificador de potência com alto-falante permite ouvir a saída.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    {
      id: 'V1',
      type: 'audio-source',
      a: [-8, 11],
      b: [-8, 19],
      label: 'Sinal',
      params: { signal: 'tom', amplitude: 0.3, frequency: 440 },
      control: [
        SOM,
        {
          param: 'amplitude',
          label: 'Amplitude do sinal (pico)',
          kind: 'slider',
          min: 0.05,
          max: 1,
          step: 0.05,
          unit: 'V',
        },
      ],
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [-8, 11],
        [9, 11],
      ],
    },
    { id: 'G2', type: 'ground', at: [-8, 19] },
    { id: 'U1', type: 'opamp', at: [12, 10], label: 'U1', params: { vcc: 12, vee: -12 } },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [9, 9],
        [4, 9],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [4, 9],
      b: [4, 19],
      label: 'R1',
      params: { resistance: 10000 },
    },
    { id: 'G4', type: 'ground', at: [4, 19] },
    {
      id: 'R2',
      type: 'resistor',
      a: [4, 4],
      b: [12, 4],
      label: 'R2',
      params: { resistance: 100000 },
      control: {
        param: 'resistance',
        label: 'Resistor de realimentação R2',
        kind: 'slider',
        min: 10000,
        max: 200000,
        step: 1000,
        unit: 'Ω',
      },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [4, 4],
        [4, 9],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [12, 4],
      b: [18, 4],
      label: 'S1',
      params: { closed: false },
      control: { param: 'closed', label: 'Fechar a realimentação', kind: 'toggle' },
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [18, 4],
        [18, 10],
      ],
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [15, 10],
        [18, 10],
      ],
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [18, 10],
        [22, 10],
      ],
    },
    ...monitor(22, 10, 1),
  ],
  probes: [
    { id: 'VIN', kind: 'voltage', plus: 'V1.a', minus: 'GND', label: 'Entrada' },
    { id: 'VOUT', kind: 'voltage', plus: 'U1.out', minus: 'GND', label: 'Saída' },
  ],
  goals: [
    {
      id: 'linear',
      description:
        'Feche S1: a saída deixa de bater nos extremos e passa a copiar a entrada, 11 vezes maior.',
      check: { readout: 'U1.saturated', op: '==', value: false },
      solution: { 'S1.closed': true },
      at: 0.02,
    },
  ],
});
