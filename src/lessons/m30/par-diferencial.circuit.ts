import { defineCircuit } from '../../engine';

/**
 * 30.2: why network cables send bits as a difference. The ground of the
 * sender and the ground of the receiver are not at the same voltage: the
 * noise source VN stands for that difference, and for any voltage induced
 * equally on both wires. A single wire is read against the receiver's
 * ground, so the noise adds to the bit (1 V with −0,8 V of noise reads
 * 0,2 V, a 0). The pair is read as the difference between its two wires,
 * and the noise, the same on both, cancels: the 100 Ω termination always
 * sees ±2 V.
 */
export default defineCircuit({
  id: 'm30/par-diferencial',
  title: 'Um fio só contra um par diferencial',
  description:
    'Um transmissor manda o mesmo bit de dois jeitos: por um fio só, lido contra o terra do receptor, e por um par de fios, lido como a diferença entre eles sobre um resistor de terminação de 100 Ω. Uma fonte de ruído desloca o terra do transmissor em relação ao do receptor, de −3 V a +3 V. No fio único o ruído soma ao bit: com −0,8 V de ruído, o bit 1 de 1 V chega como 0,2 V. No par, os dois fios sobem e descem juntos e a diferença continua em 2 V.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'VS',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 10],
      label: 'Bit no fio único',
      params: { voltage: 1 },
      control: {
        param: 'voltage',
        label: 'Bit no fio único',
        kind: 'select',
        options: [
          { value: 1, label: 'Bit 1 (1 V)' },
          { value: 0, label: 'Bit 0 (0 V)' },
        ],
      },
    },
    {
      id: 'VN',
      type: 'dc-voltage',
      a: [0, 10],
      b: [0, 20],
      label: 'Ruído entre os terras',
      params: { voltage: 0 },
      control: {
        param: 'voltage',
        label: 'Ruído entre os terras',
        kind: 'slider',
        min: -3,
        max: 3,
        step: 0.1,
        unit: 'V',
      },
    },
    {
      id: 'W1',
      type: 'wire',
      label: 'Fio único',
      points: [
        [0, 0],
        [40, 0],
      ],
    },
    {
      id: 'RC',
      type: 'resistor',
      a: [40, 0],
      b: [40, 20],
      label: 'Receptor do fio único',
      params: { resistance: 1000, watts: 0.25 },
    },
    {
      id: 'WG',
      type: 'wire',
      label: 'Terra do receptor',
      points: [
        [40, 20],
        [0, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 20] },
    {
      id: 'WN',
      type: 'wire',
      points: [
        [0, 10],
        [6, 10],
      ],
    },
    {
      id: 'RA',
      type: 'resistor',
      a: [6, 6],
      b: [6, 10],
      label: '50 Ω',
      params: { resistance: 50, watts: 0.25 },
    },
    {
      id: 'RB',
      type: 'resistor',
      a: [6, 10],
      b: [6, 14],
      label: '50 Ω',
      params: { resistance: 50, watts: 0.25 },
    },
    {
      id: 'VD',
      type: 'dc-voltage',
      a: [14, 6],
      b: [14, 14],
      label: 'Bit no par',
      params: { voltage: 2 },
      control: {
        param: 'voltage',
        label: 'Bit no par',
        kind: 'select',
        options: [
          { value: 2, label: 'Bit 1 (+2 V)' },
          { value: -2, label: 'Bit 0 (−2 V)' },
        ],
      },
    },
    {
      id: 'WA0',
      type: 'wire',
      points: [
        [6, 6],
        [14, 6],
      ],
    },
    {
      id: 'WB0',
      type: 'wire',
      points: [
        [6, 14],
        [14, 14],
      ],
    },
    {
      id: 'WA',
      type: 'wire',
      label: 'Fio A do par',
      points: [
        [14, 6],
        [30, 6],
      ],
    },
    {
      id: 'WB',
      type: 'wire',
      label: 'Fio B do par',
      points: [
        [14, 14],
        [30, 14],
      ],
    },
    {
      id: 'RT',
      type: 'resistor',
      a: [30, 6],
      b: [30, 14],
      label: 'Terminação 100 Ω',
      params: { resistance: 100, watts: 0.25 },
    },
  ],
  probes: [
    { id: 'VC', kind: 'voltage', plus: 'RC.a', minus: 'GND', label: 'Fio único, lido no receptor' },
    { id: 'VA', kind: 'voltage', plus: 'RT.a', minus: 'GND', label: 'Fio A contra o terra' },
    { id: 'VB', kind: 'voltage', plus: 'RT.b', minus: 'GND', label: 'Fio B contra o terra' },
    { id: 'VAB', kind: 'voltage', plus: 'RT.a', minus: 'RT.b', label: 'Diferença entre A e B' },
  ],
  goals: [
    {
      id: 'sem-ruido',
      description: 'Sem ruído, o fio único chega com 1 V e o par com 2 V.',
      check: { readout: 'VC', op: 'between', value: [0.99, 1.01] },
    },
    {
      id: 'erro',
      description: 'Com −0,8 V de ruído, o fio único chega com 0,2 V: o receptor lê um 0.',
      check: { readout: 'VC', op: 'between', value: [0.19, 0.21] },
      solution: { 'VN.voltage': -0.8 },
    },
    {
      id: 'par-imune',
      description: 'Com 3 V de ruído, a diferença no par continua em 2 V.',
      check: { readout: 'VAB', op: 'between', value: [1.99, 2.01] },
      solution: { 'VN.voltage': 3 },
    },
    {
      id: 'fios-sobem',
      description: 'Com 3 V de ruído, o fio A fica em 4 V contra o terra.',
      check: { readout: 'VA', op: 'between', value: [3.99, 4.01] },
      solution: { 'VN.voltage': 3 },
    },
  ],
});
