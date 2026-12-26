import { defineCircuit } from '../../engine';

/**
 * 36.2: the classic bench demonstration of why the grid raises the voltage.
 * Two identical "plants" of 12 V AC feed the same 12 V, 21 W lamp through
 * the same "transmission line": two wires of 2 Ω each (a few metres of thin
 * wire, or kilometres of a real line scaled down). Plant A sends 12 V straight
 * down the line: the 1,3 A of the lamp drops about 5 V in the wires and
 * the lamp gets 6,8 V and stays dim. Plant B raises to 120 V with a 1:10 transformer, sends a
 * tenth of the current and lowers back to 12 V at the end: the line drops
 * 0,7 V of 120 and the lamp gets 11,5 V. The line loss falls from 6,8 W
 * to 0,12 W, more than 50 times less. Values are checked in ./m36.test.ts.
 */
const LINE = 2;

export default defineCircuit({
  id: 'm36/linha-em-miniatura',
  title: 'A mesma linha, com e sem transformadores',
  description:
    'Dois geradores iguais de 12 V de corrente alternada alimentam lâmpadas iguais de 12 V e 21 W por linhas iguais, de dois fios de 2 Ω cada. Em cima, a usina A manda os 12 V direto pela linha: a corrente passa de 1 A, a linha derruba mais de 4 V e a lâmpada fica fraca. Embaixo, a usina B eleva a tensão para 120 V com um transformador de 1 para 10, manda um décimo da corrente pela linha e abaixa de novo para 12 V no fim: a linha derruba menos de 1 V e a lâmpada acende quase normal. A perda nos fios cai de quase 7 W para pouco mais de 0,1 W.',
  analysis: { kind: 'transient', dt: 1e-4, speed: 0.1 },
  elements: [
    {
      id: 'VA',
      type: 'ac-voltage',
      a: [0, 0],
      b: [0, 10],
      label: 'Usina A, 12 V',
      params: { amplitude: 12 * Math.SQRT2, frequency: 60 },
    },
    {
      id: 'RA1',
      type: 'resistor',
      a: [0, 0],
      b: [16, 0],
      label: 'Linha (ida), 2 Ω',
      params: { resistance: LINE, watts: 50 },
    },
    {
      id: 'LA',
      type: 'lamp',
      a: [16, 0],
      b: [16, 10],
      label: 'Lâmpada A',
      params: { voltage: 12, power: 21 },
    },
    {
      id: 'RA2',
      type: 'resistor',
      a: [16, 10],
      b: [0, 10],
      label: 'Linha (volta), 2 Ω',
      params: { resistance: LINE, watts: 50 },
    },
    { id: 'GA', type: 'ground', at: [0, 10] },
    {
      id: 'VB',
      type: 'ac-voltage',
      a: [-4, 17],
      b: [-4, 25],
      label: 'Usina B, 12 V',
      params: { amplitude: 12 * Math.SQRT2, frequency: 60 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [-4, 17],
        [-4, 19],
        [2, 19],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [-4, 25],
        [-4, 23],
        [2, 23],
      ],
    },
    { id: 'GB', type: 'ground', at: [-4, 25] },
    {
      id: 'T1',
      type: 'transformer',
      at: [4, 21],
      label: 'Elevador 12 V → 120 V',
      params: {
        ratio: 0.1,
        inductance: 1,
        coupling: 0.999,
        rPrimary: 0.015,
        rSecondary: 1.5,
        voltage: 12,
        power: 40,
      },
    },
    {
      id: 'RB1',
      type: 'resistor',
      a: [6, 19],
      b: [20, 19],
      label: 'Linha (ida), 2 Ω',
      params: { resistance: LINE, watts: 50 },
    },
    {
      id: 'RB2',
      type: 'resistor',
      a: [20, 23],
      b: [6, 23],
      label: 'Linha (volta), 2 Ω',
      params: { resistance: LINE, watts: 50 },
    },
    { id: 'GL', type: 'ground', at: [20, 23] },
    {
      id: 'T2',
      type: 'transformer',
      at: [22, 21],
      label: 'Abaixador 120 V → 12 V',
      params: {
        ratio: 10,
        inductance: 100,
        coupling: 0.999,
        rPrimary: 1.5,
        rSecondary: 0.015,
        voltage: 120,
        power: 40,
      },
    },
    {
      id: 'LB',
      type: 'lamp',
      a: [24, 19],
      b: [24, 23],
      label: 'Lâmpada B',
      params: { voltage: 12, power: 21 },
    },
    { id: 'GS', type: 'ground', at: [24, 23] },
  ],
  probes: [
    { id: 'VLA', kind: 'voltage', plus: 'LA.a', minus: 'LA.b', label: 'Tensão na lâmpada A' },
    { id: 'ILA', kind: 'current', element: 'RA1', label: 'Corrente na linha A' },
    { id: 'VLB', kind: 'voltage', plus: 'LB.a', minus: 'LB.b', label: 'Tensão na lâmpada B' },
    { id: 'ILB', kind: 'current', element: 'RB1', label: 'Corrente na linha B' },
  ],
  goals: [
    {
      id: 'fraca',
      description: 'Sem transformadores, a linha derruba a tensão e a lâmpada A fica fraca.',
      check: { readout: 'LA.brightness', op: '<', value: 0.6 },
    },
    {
      id: 'forte',
      description: 'Com a linha em 120 V, a lâmpada B acende quase normal.',
      check: { readout: 'LB.brightness', op: 'between', value: [0.8, 1.1] },
    },
  ],
});
