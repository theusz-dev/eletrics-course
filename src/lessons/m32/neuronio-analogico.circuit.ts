import { defineCircuit } from '../../engine';

/**
 * 32.2: one artificial neuron built with two op amps. U1 is an inverting
 * summer: each input reaches the summing node through its own resistor, and
 * the weight of that input is Rf/R (10 kΩ/10 kΩ = 1, 10 kΩ/20 kΩ = 0,5). A
 * −5 V source through 20 kΩ is the bias: it subtracts 2,5 V from the sum.
 * U1's output is the weighted sum with the sign flipped,
 * −(w1·x1 + w2·x2 − 2,5 V). U2, with no feedback and a 5 V supply, is the
 * activation: its output goes high, and the LED lights, when the weighted
 * sum passes the bias. With the default weights the neuron fires when
 * x1 + 0,5·x2 > 2,5 V. Values are checked in ./m32.test.ts.
 */
export default defineCircuit({
  id: 'm32/neuronio-analogico',
  title: 'Um neurônio feito com amplificadores operacionais',
  description:
    'Duas fontes ajustáveis de 0 a 5 V fazem o papel de dois sensores. Cada uma chega a um somador inversor por um resistor, que é o peso daquela entrada: com 10 kΩ na realimentação, 10 kΩ dá peso 1 e 20 kΩ dá peso 0,5. Uma fonte de −5 V por 20 kΩ é o viés, que tira 2,5 V da soma. A saída do somador vai a um segundo amplificador operacional, sem realimentação e alimentado com 5 V, que funciona como comparador: a saída dele sobe e acende um LED quando a soma ponderada passa do viés. Com os pesos iniciais, o LED acende quando a entrada 1 mais metade da entrada 2 passa de 2,5 V.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'X2',
      type: 'dc-voltage',
      a: [-6, -4],
      b: [-6, 6],
      label: 'Entrada 2 (x₂)',
      params: { voltage: 1 },
      control: {
        param: 'voltage',
        label: 'Entrada 2 (x₂)',
        kind: 'slider',
        min: 0,
        max: 5,
        step: 0.1,
        unit: 'V',
      },
    },
    { id: 'G1', type: 'ground', at: [-6, 6] },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [-6, -4],
        [4, -4],
      ],
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [4, -4],
      b: [12, -4],
      label: 'Peso 2',
      params: { resistance: 20000 },
      control: {
        param: 'resistance',
        label: 'Peso da entrada 2',
        kind: 'select',
        options: [
          { value: 5000, label: '2 (5 kΩ)' },
          { value: 10000, label: '1 (10 kΩ)' },
          { value: 20000, label: '0,5 (20 kΩ)' },
          { value: 100000, label: '0,1 (100 kΩ)' },
        ],
      },
    },
    {
      id: 'X1',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 6],
      label: 'Entrada 1 (x₁)',
      params: { voltage: 1.5 },
      control: {
        param: 'voltage',
        label: 'Entrada 1 (x₁)',
        kind: 'slider',
        min: 0,
        max: 5,
        step: 0.1,
        unit: 'V',
      },
    },
    { id: 'G2', type: 'ground', at: [0, 6] },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [0, 0],
        [4, 0],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [4, 0],
      b: [12, 0],
      label: 'Peso 1',
      params: { resistance: 10000 },
      control: {
        param: 'resistance',
        label: 'Peso da entrada 1',
        kind: 'select',
        options: [
          { value: 5000, label: '2 (5 kΩ)' },
          { value: 10000, label: '1 (10 kΩ)' },
          { value: 20000, label: '0,5 (20 kΩ)' },
          { value: 100000, label: '0,1 (100 kΩ)' },
        ],
      },
    },
    {
      id: 'VB',
      type: 'dc-voltage',
      a: [2, 10],
      b: [2, 4],
      label: 'Viés, −5 V',
      params: { voltage: 5 },
    },
    { id: 'G3', type: 'ground', at: [2, 10] },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [2, 4],
        [4, 4],
      ],
    },
    {
      id: 'RB',
      type: 'resistor',
      a: [4, 4],
      b: [12, 4],
      label: 'Viés',
      params: { resistance: 20000 },
      control: {
        param: 'resistance',
        label: 'Resistor do viés',
        kind: 'select',
        options: [
          { value: 10000, label: '5 V (10 kΩ)' },
          { value: 20000, label: '2,5 V (20 kΩ)' },
          { value: 50000, label: '1 V (50 kΩ)' },
        ],
      },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [12, -8],
        [12, -4],
        [12, 0],
        [12, 4],
        [12, 9],
      ],
    },
    {
      id: 'RF',
      type: 'resistor',
      a: [12, -8],
      b: [20, -8],
      label: 'Realimentação, 10 kΩ',
      params: { resistance: 10000 },
    },
    { id: 'U1', type: 'opamp', at: [15, 10], label: 'Soma', params: { vcc: 12, vee: -12 } },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [12, 11],
        [10, 11],
        [10, 13],
      ],
    },
    { id: 'G4', type: 'ground', at: [10, 13] },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [20, -8],
        [20, 10],
        [18, 10],
      ],
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [20, 10],
        [22, 10],
        [22, 11],
        [24, 11],
      ],
    },
    {
      id: 'U2',
      type: 'opamp',
      at: [27, 12],
      label: 'Ativação',
      params: { vcc: 5, vee: 0, headroom: 0.1, gain: 1e6 },
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [24, 13],
        [24, 16],
      ],
    },
    { id: 'G5', type: 'ground', at: [24, 16] },
    {
      id: 'W9',
      type: 'wire',
      points: [
        [30, 12],
        [32, 12],
      ],
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [32, 12],
      b: [32, 18],
      label: '330 Ω',
      params: { resistance: 330 },
    },
    {
      id: 'D1',
      type: 'led',
      a: [32, 18],
      b: [32, 24],
      label: 'Saída do neurônio',
      params: { color: 'green' },
    },
    { id: 'G6', type: 'ground', at: [32, 24] },
  ],
  probes: [
    { id: 'VS', kind: 'voltage', plus: 'U1.out', minus: 'GND', label: 'Saída do somador' },
    { id: 'VO', kind: 'voltage', plus: 'U2.out', minus: 'GND', label: 'Saída do neurônio' },
  ],
  goals: [
    {
      id: 'dispara',
      description:
        'Suba a entrada 1 até o LED acender: com peso 0,5 na entrada 2 em 1 V, isso acontece logo acima de 2 V.',
      check: { readout: 'D1.brightness', op: '>', value: 0.1 },
      solution: { 'X1.voltage': 2.5 },
    },
  ],
});
