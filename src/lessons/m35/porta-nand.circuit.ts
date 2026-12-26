import { defineCircuit } from '../../engine';

/**
 * 35.10: a two-input CMOS NAND gate, as in one quarter of a 4011 or in any
 * standard-cell library. Two P-channel transistors in parallel from 3,3 V to
 * the output, two N-channel in series from the output to ground. Same small
 * transistors as ./inversor-cmos.circuit.ts. The P-channel `vds` readout is
 * the source-to-drain drop: 0 when the output is high, 3,3 V when it is low.
 */
const MOS = { vth: 0.7, kp: 200e-6, lambda: 0.05, power: 0.05 };
const LEVELS = [
  { value: 0, label: '0 (0 V)' },
  { value: 3.3, label: '1 (3,3 V)' },
];

export default defineCircuit({
  id: 'm35/porta-nand',
  title: 'Porta NAND em CMOS',
  description:
    'Uma alimentação de 3,3 V liga ao source de dois transistores canal P em paralelo, com os drenos na saída. Da saída para o negativo há dois transistores canal N em série. A entrada A comanda um canal P e o canal N de cima; a entrada B comanda o outro canal P e o canal N de baixo. Cada entrada vale 0 (0 V) ou 1 (3,3 V). A saída só vai a 0 V quando as duas entradas valem 1, porque só então os dois canais N em série conduzem e os dois canais P estão desligados. Em qualquer outra combinação, pelo menos um canal P liga a saída aos 3,3 V.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'VDD',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 30],
      label: 'Alimentação 3,3 V',
      params: { voltage: 3.3 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [16, 0],
        [26, 0],
        [26, 2],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [16, 0],
        [16, 2],
      ],
    },
    { id: 'QPA', type: 'pmos', at: [15, 4], rot: 180, flip: true, label: 'P (A)', params: MOS },
    { id: 'QPB', type: 'pmos', at: [27, 4], rot: 180, label: 'P (B)', params: MOS },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [16, 6],
        [16, 9],
        [16, 10],
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [16, 9],
        [26, 9],
        [26, 6],
      ],
    },
    { id: 'QNA', type: 'nmos', at: [15, 12], label: 'N (A)', params: MOS },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [16, 14],
        [16, 16],
      ],
    },
    { id: 'QNB', type: 'nmos', at: [17, 18], flip: true, label: 'N (B)', params: MOS },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [13, 4],
        [11, 4],
        [11, 8],
        [11, 12],
        [13, 12],
      ],
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [6, 8],
        [11, 8],
      ],
    },
    {
      id: 'VA',
      type: 'dc-voltage',
      a: [6, 8],
      b: [6, 30],
      label: 'Entrada A',
      params: { voltage: 0 },
      control: { param: 'voltage', label: 'Entrada A', kind: 'select', options: LEVELS },
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [29, 4],
        [31, 4],
        [31, 11],
        [31, 18],
        [19, 18],
      ],
    },
    {
      id: 'W9',
      type: 'wire',
      points: [
        [31, 11],
        [36, 11],
      ],
    },
    {
      id: 'VB',
      type: 'dc-voltage',
      a: [36, 11],
      b: [36, 30],
      label: 'Entrada B',
      params: { voltage: 0 },
      control: { param: 'voltage', label: 'Entrada B', kind: 'select', options: LEVELS },
    },
    {
      id: 'W10',
      type: 'wire',
      points: [
        [16, 20],
        [16, 30],
      ],
    },
    {
      id: 'W11',
      type: 'wire',
      points: [
        [36, 30],
        [16, 30],
        [6, 30],
        [0, 30],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 30] },
  ],
  probes: [
    { id: 'VOUT', kind: 'voltage', plus: 'QNA.d', minus: 'GND', label: 'Saída' },
    { id: 'IDD', kind: 'current', element: 'VDD', label: 'Corrente da alimentação' },
  ],
  goals: [
    {
      id: 'zero-zero',
      description: 'A = 0 e B = 0: a saída fica em 1 (3,3 V).',
      check: { readout: 'QPA.vds', op: '<', value: 0.05 },
    },
    {
      id: 'um-zero',
      description: 'Só A = 1: a saída continua em 1, pelo canal P de B.',
      check: { readout: 'QPB.vds', op: '<', value: 0.05 },
      solution: { 'VA.voltage': 3.3 },
    },
    {
      id: 'um-um',
      description: 'A = 1 e B = 1: os dois canais N conduzem e a saída vai a 0.',
      check: { readout: 'QPA.vds', op: '>', value: 3.2 },
      solution: { 'VA.voltage': 3.3, 'VB.voltage': 3.3 },
    },
  ],
});
