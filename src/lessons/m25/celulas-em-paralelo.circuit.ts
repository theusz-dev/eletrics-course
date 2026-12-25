import { defineCircuit } from '../../engine';

/**
 * 25.2: two lithium cells joined in parallel at different charges. A full
 * cell (4,1 V) and an empty one (3,3 V), 30 mΩ of internal resistance each,
 * joined by a nickel strip of 20 mΩ: about 10 A flow from one to the other
 * the instant they touch. Through 10 Ω the same charge moves at 80 mA.
 */
export default defineCircuit({
  id: 'm25/celulas-em-paralelo',
  title: 'Duas células em paralelo com cargas diferentes',
  description:
    'Uma célula de lítio cheia, com 4,1 V, e uma quase vazia, com 3,3 V, cada uma com 30 miliohms de resistência interna. Uma chave fecha a ligação entre os positivos, passando por uma tira de níquel ou por um resistor. Com a tira, cerca de 10 A passam da célula cheia para a vazia no instante da ligação. Com um resistor de 10 ohms, a corrente cai para 80 miliampères.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'B1',
      type: 'battery',
      a: [0, 4],
      b: [0, 14],
      label: 'Célula cheia',
      params: { voltage: 4.1, resistance: 0.03 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 4],
        [0, 0],
        [6, 0],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [6, 0],
      b: [12, 0],
      label: 'Ligar',
      control: { param: 'closed', label: 'Encostar a tira de níquel', kind: 'toggle' },
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [12, 0],
      b: [20, 0],
      label: 'Ligação',
      params: { resistance: 0.02, watts: 1000 },
      control: {
        param: 'resistance',
        label: 'Resistência da ligação',
        kind: 'select',
        options: [
          { value: 0.02, label: 'Tira de níquel (0,02 Ω)' },
          { value: 1, label: 'Resistor de 1 Ω' },
          { value: 10, label: 'Resistor de 10 Ω' },
        ],
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [20, 0],
        [26, 0],
        [26, 4],
      ],
    },
    {
      id: 'B2',
      type: 'battery',
      a: [26, 4],
      b: [26, 14],
      label: 'Célula vazia',
      params: { voltage: 3.3, resistance: 0.03 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [26, 14],
        [26, 18],
        [0, 18],
        [0, 14],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 18] },
  ],
  probes: [
    { id: 'I', kind: 'current', element: 'RL', label: 'Corrente entre as células' },
    { id: 'P', kind: 'power', element: 'RL', label: 'Potência na ligação' },
    { id: 'V1', kind: 'voltage', plus: 'B1.a', minus: 'GND', label: 'Tensão da célula cheia' },
    { id: 'V2', kind: 'voltage', plus: 'B2.a', minus: 'GND', label: 'Tensão da célula vazia' },
  ],
  goals: [
    {
      id: 'tira',
      description: 'Com a tira de níquel, cerca de 10 A passam de uma célula para a outra.',
      check: { readout: 'I', op: 'between', value: [9.5, 10.5] },
      solution: { 'S1.closed': true },
    },
    {
      id: 'resistor',
      description: 'Com o resistor de 10 Ω, a corrente cai para cerca de 80 mA.',
      check: { readout: 'I', op: 'between', value: [0.075, 0.085] },
      solution: { 'S1.closed': true, 'RL.resistance': 10 },
    },
  ],
});
