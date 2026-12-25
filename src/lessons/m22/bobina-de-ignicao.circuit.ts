import { defineCircuit } from '../../engine';

/** 22.6: ignition coil charged and cut by the engine computer, firing a spark plug. */
export default defineCircuit({
  id: 'm22/bobina-de-ignicao',
  title: 'Bobina de ignição e vela',
  description:
    'A bateria alimenta o terminal 15 da bobina. A saída da central liga o terminal 1 à massa durante o tempo de carga e depois corta a corrente. O terminal 4 leva a alta tensão à vela. Os canais mostram a tensão no terminal 1 e na vela, e a corrente que sai da bateria.',
  analysis: { kind: 'transient', dt: 1e-5, speed: 0.02 },
  elements: [
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 16],
      label: 'Bateria',
      params: { voltage: 14 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [0, -2],
        [8, -2],
        [8, 4],
        [9, 4],
      ],
    },
    {
      id: 'B1',
      type: 'ignition-coil',
      at: [12, 6],
      label: 'Bobina e vela',
      control: {
        param: 'fault',
        label: 'Defeito',
        kind: 'select',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'vela-gasta', label: 'Vela gasta' },
          { value: 'vela-suja', label: 'Vela suja de fuligem' },
          { value: 'espiras-em-curto', label: 'Bobina com espiras em curto' },
        ],
      },
    },
    {
      id: 'ECU',
      type: 'ecu-driver',
      at: [4, 13],
      label: 'Central',
      params: { rpm: 1500, pulse: 3, clamp: 380 },
      control: [
        {
          param: 'rpm',
          label: 'Rotação do motor',
          kind: 'slider',
          min: 500,
          max: 6000,
          step: 100,
          unit: 'rpm',
        },
        {
          param: 'pulse',
          label: 'Tempo de carga da bobina',
          kind: 'slider',
          min: 0.5,
          max: 6,
          step: 0.1,
          unit: 'ms',
        },
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [9, 8],
        [4, 8],
        [4, 10],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [15, 4],
        [22, 4],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [22, 4],
      b: [22, 16],
      label: 'Ponta de prova',
      params: { resistance: 1e8 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [15, 8],
        [15, 16],
      ],
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [0, 16],
        [4, 16],
        [15, 16],
        [22, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [
    { id: 'V1C', kind: 'voltage', plus: 'ECU.out', minus: 'GND', label: 'Terminal 1 (primário)' },
    { id: 'VHV', kind: 'voltage', plus: 'R1.a', minus: 'GND', label: 'Vela (alta tensão)' },
    { id: 'IP', kind: 'current', element: 'V1', label: 'Corrente da bobina' },
  ],
  goals: [
    {
      id: 'corrente',
      description: 'Com 3 ms de carga, a corrente no corte é de cerca de 6,8 A.',
      check: { readout: 'B1.peakCurrent', op: 'between', value: [6.6, 7] },
      at: 0.1,
    },
    {
      id: 'faisca',
      description: 'Há uma faísca a cada duas voltas, sem falhas.',
      check: { readout: 'B1.sparks', op: '>=', value: 2 },
      at: 0.1,
    },
    {
      id: 'suja',
      description: 'Com a vela suja, não há faísca.',
      check: { readout: 'B1.sparks', op: '==', value: 0 },
      solution: { 'B1.fault': 'vela-suja' },
      at: 0.1,
    },
    {
      id: 'curta',
      description: 'Com tempo de carga de 0,6 ms, a bobina não junta energia e falha.',
      check: { readout: 'B1.misfires', op: '>=', value: 1 },
      solution: { 'ECU.pulse': 0.6 },
      at: 0.1,
    },
  ],
});
