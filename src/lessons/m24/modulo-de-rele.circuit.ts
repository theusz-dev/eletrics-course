import { defineCircuit } from '../../engine';

/**
 * 24.1 and 24.8: the circuit of the study board before it becomes a board.
 * The values the lessons quote are checked in ./circuito.test.ts.
 */
export default defineCircuit({
  id: 'm24/modulo-de-rele',
  title: 'Módulo de relé: o circuito que vai virar placa',
  description:
    'Uma fonte de 3,3 V e uma chave fazem o papel do pino de um microcontrolador. O sinal vai, por um resistor de 1 kΩ (ajustável até 100 kΩ), à base de um transistor NPN e, por outro resistor de 1 kΩ, a um LED verde. O transistor liga ao negativo a bobina de um relé de 5 V, que tem um diodo de roda livre em paralelo e um capacitor de 100 µF na alimentação. O contato normalmente aberto do relé acende uma lâmpada de 12 V e 5 W, alimentada por uma fonte separada.',
  analysis: { kind: 'transient', dt: 0.0005, speed: 1 },
  elements: [
    { id: 'V1', type: 'dc-voltage', a: [0, 6], b: [0, 28], label: 'Placa', params: { voltage: 5 } },
    {
      id: 'C1',
      type: 'capacitor',
      a: [9, 6],
      b: [9, 28],
      label: 'C1',
      params: { capacitance: 0.0001 },
    },
    {
      id: 'VS',
      type: 'dc-voltage',
      a: [12, 14],
      b: [12, 28],
      label: 'Sinal 3,3 V',
      params: { voltage: 3.3 },
    },
    {
      id: 'S1',
      type: 'switch',
      a: [12, 14],
      b: [18, 14],
      label: 'Comando',
      control: { param: 'closed', label: 'Comando do microcontrolador', kind: 'toggle' },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [20, 14],
      b: [28, 14],
      label: 'R1',
      params: { resistance: 1000 },
      control: {
        param: 'resistance',
        label: 'Resistor de base',
        kind: 'slider',
        min: 1000,
        max: 100000,
        log: true,
        unit: 'Ω',
      },
    },
    { id: 'R2', type: 'resistor', a: [20, 18], b: [20, 23], params: { resistance: 1000 } },
    { id: 'LD1', type: 'led', a: [20, 23], b: [20, 28], label: 'LD1', params: { color: 'green' } },
    {
      id: 'Q1',
      type: 'npn',
      at: [30, 14],
      label: 'Q1',
      params: { beta: 200, vceo: 45, power: 0.6 },
    },
    { id: 'D1', type: 'diode', a: [26, 10], b: [26, 4], label: 'D1', params: { model: 'signal' } },
    {
      id: 'K1',
      type: 'relay-spdt',
      at: [34, 8],
      label: 'K1',
      params: { coilVoltage: 5, coilResistance: 70 },
    },
    {
      id: 'V2',
      type: 'dc-voltage',
      a: [50, 4],
      b: [50, 28],
      label: '12 V da carga',
      params: { voltage: 12 },
    },
    {
      id: 'L1',
      type: 'lamp',
      a: [46, 4],
      b: [40, 4],
      label: 'Lâmpada 12 V',
      params: { voltage: 12, power: 5 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 6],
        [9, 6],
        [9, 4],
        [26, 4],
        [32, 4],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [18, 14],
        [20, 14],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [20, 14],
        [20, 18],
      ],
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [31, 12],
        [31, 10],
      ],
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [31, 10],
        [26, 10],
      ],
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [31, 10],
        [32, 10],
      ],
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [32, 4],
        [32, 6],
      ],
    },
    {
      id: 'W9',
      type: 'wire',
      points: [
        [37, 6],
        [40, 6],
        [40, 4],
      ],
    },
    {
      id: 'W10',
      type: 'wire',
      points: [
        [46, 4],
        [50, 4],
      ],
    },
    {
      id: 'W11',
      type: 'wire',
      points: [
        [36, 10],
        [36, 28],
      ],
    },
    {
      id: 'W12',
      type: 'wire',
      points: [
        [31, 16],
        [31, 28],
      ],
    },
    {
      id: 'W13',
      type: 'wire',
      points: [
        [0, 28],
        [9, 28],
        [12, 28],
        [20, 28],
        [31, 28],
        [36, 28],
        [50, 28],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 28] },
  ],
  probes: [
    { id: 'IB', kind: 'current', element: 'R1', label: 'Corrente de base' },
    { id: 'IK', kind: 'current', element: 'W8', label: 'Corrente na bobina' },
    { id: 'IL', kind: 'current', element: 'L1', label: 'Corrente na lâmpada' },
  ],
});
