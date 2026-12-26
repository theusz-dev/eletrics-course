import { defineCircuit } from '../../engine';

/**
 * 35.2: the CMOS inverter, the cell every digital chip repeats billions of
 * times. One P-channel transistor from the 3,3 V supply to the output, one
 * N-channel from the output to ground, gates tied together. Tiny transistors
 * (Shichman-Hodges, kp of a few hundred µA/V², threshold 0,7 V), so the
 * supply current is in microamperes. The values the lesson quotes are checked
 * below and in ./m35.test.ts.
 */
export default defineCircuit({
  id: 'm35/inversor-cmos',
  title: 'O inversor CMOS',
  description:
    'Uma alimentação de 3,3 V liga ao source de um transistor MOS canal P. O dreno dele é a saída, que também vai ao dreno de um transistor canal N, com o source no negativo. Os dois gates estão juntos e recebem a tensão de entrada, de 0 V a 3,3 V. Com a entrada em 0 V, só o canal P conduz e a saída fica em 3,3 V; com 3,3 V, só o canal N conduz e a saída vai a 0 V. Nos dois extremos a corrente da alimentação é praticamente zero. Só perto da metade, em torno de 1,65 V, os dois conduzem juntos e passa uma corrente de cerca de 100 µA.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'VDD',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 24],
      label: 'Alimentação 3,3 V',
      params: { voltage: 3.3 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [16, 0],
        [16, 2],
      ],
    },
    {
      id: 'QP',
      type: 'pmos',
      at: [15, 4],
      rot: 180,
      flip: true,
      label: 'Canal P',
      params: { vth: 0.7, kp: 200e-6, lambda: 0.05, power: 0.05 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [16, 6],
        [16, 10],
        [16, 12],
      ],
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [16, 10],
        [24, 10],
      ],
    },
    {
      id: 'QN',
      type: 'nmos',
      at: [15, 14],
      label: 'Canal N',
      params: { vth: 0.7, kp: 200e-6, lambda: 0.05, power: 0.05 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [13, 4],
        [11, 4],
        [11, 9],
        [11, 14],
        [13, 14],
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [6, 9],
        [11, 9],
      ],
    },
    {
      id: 'VIN',
      type: 'dc-voltage',
      a: [6, 9],
      b: [6, 24],
      label: 'Entrada',
      params: { voltage: 0 },
      control: {
        param: 'voltage',
        label: 'Tensão na entrada',
        kind: 'slider',
        min: 0,
        max: 3.3,
        step: 0.05,
        unit: 'V',
      },
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [16, 16],
        [16, 24],
        [6, 24],
        [0, 24],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 24] },
  ],
  probes: [
    { id: 'VOUT', kind: 'voltage', plus: 'QN.d', minus: 'GND', label: 'Tensão na saída' },
    { id: 'IDD', kind: 'current', element: 'VDD', label: 'Corrente da alimentação' },
  ],
  goals: [
    {
      id: 'zero-um',
      description: 'Com 0 V na entrada, a saída fica em 3,3 V.',
      check: { readout: 'QN.vds', op: '>', value: 3.25 },
    },
    {
      id: 'um-zero',
      description: 'Com 3,3 V na entrada, a saída vai a 0 V.',
      check: { readout: 'QN.vds', op: '<', value: 0.05 },
      solution: { 'VIN.voltage': 3.3 },
    },
    {
      id: 'sem-consumo',
      description: 'Parado em 0 ou em 1, o inversor quase não puxa corrente.',
      check: { readout: 'QN.id', op: '<', value: 1e-7 },
      solution: { 'VIN.voltage': 3.3 },
    },
    {
      id: 'meio',
      description:
        'Ponha 1,65 V na entrada: os dois transistores conduzem juntos. Quanto passa da alimentação ao negativo?',
      check: { readout: 'QN.id', op: 'between', value: [80e-6, 120e-6] },
      solution: { 'VIN.voltage': 1.65 },
    },
  ],
});
