import { defineCircuit } from '../../engine';

/**
 * 29.2: a two-wire 4–20 mA loop. The 24 V supply of the panel feeds the
 * transmitter, the current goes down the cable and comes back through the
 * 250 Ω resistor of the PLC input, which reads 1 to 5 V. The transmitter is
 * a current source: the current does not depend on the cable, but the
 * voltage left for the transmitter does (24 − I · R). Typical two-wire
 * transmitters need about 10 to 12 V at their terminals; see the manual.
 */
export default defineCircuit({
  id: 'm29/laco-4-20-ma',
  title: 'O laço de 4 a 20 mA',
  description:
    'Uma fonte de 24 V alimenta um transmissor de dois fios, que controla a corrente do laço entre 4 e 20 mA. A corrente passa pelo cabo, com resistência ajustável, e volta pelo resistor de 250 Ω da entrada do CLP. Com 4 mA a entrada lê 1 V; com 12 mA, 3 V; com 20 mA, 5 V. O cabo não muda a corrente, mas tira tensão do transmissor: com 20 mA e 20 Ω de cabo, sobram 18,6 V nos terminais dele.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 18],
      label: 'Fonte 24 V do painel',
      params: { voltage: 24 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [8, 0],
      ],
    },
    {
      id: 'TX',
      type: 'dc-current',
      a: [18, 0],
      b: [8, 0],
      label: 'Transmissor de nível',
      params: { current: 0.012 },
      control: {
        param: 'current',
        label: 'Corrente do transmissor',
        kind: 'slider',
        min: 0.004,
        max: 0.02,
        step: 0.0005,
        unit: 'A',
      },
    },
    {
      id: 'RC',
      type: 'resistor',
      a: [18, 0],
      b: [30, 0],
      label: 'Cabo (ida e volta)',
      params: { resistance: 20, watts: 1 },
      control: {
        param: 'resistance',
        label: 'Resistência do cabo',
        kind: 'slider',
        min: 1,
        max: 700,
        step: 1,
        unit: 'Ω',
      },
    },
    {
      id: 'RS',
      type: 'resistor',
      a: [30, 0],
      b: [30, 18],
      label: '250 Ω da entrada do CLP',
      params: { resistance: 250, watts: 0.25 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [30, 18],
        [0, 18],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 18] },
  ],
  probes: [
    { id: 'VIN', kind: 'voltage', plus: 'RS.a', minus: 'GND', label: 'Tensão na entrada do CLP' },
    {
      id: 'VTX',
      kind: 'voltage',
      plus: 'TX.b',
      minus: 'TX.a',
      label: 'Tensão nos terminais do transmissor',
    },
  ],
  goals: [
    {
      id: '12-ma',
      description: 'Com 12 mA, a entrada do CLP lê 3 V.',
      check: { readout: 'VIN', op: 'between', value: [2.99, 3.01] },
    },
    {
      id: '20-ma',
      description: 'Com 20 mA, a entrada lê 5 V e sobram 18,6 V no transmissor.',
      check: { readout: 'VTX', op: 'between', value: [18.55, 18.65] },
      solution: { 'TX.current': 0.02 },
    },
    {
      id: '4-ma',
      description: 'Com 4 mA, a entrada lê 1 V.',
      check: { readout: 'VIN', op: 'between', value: [0.99, 1.01] },
      solution: { 'TX.current': 0.004 },
    },
    {
      id: 'cabo-longo',
      description: 'Com 20 mA e 350 Ω de cabo, sobram só 12 V para o transmissor.',
      check: { readout: 'VTX', op: 'between', value: [11.95, 12.05] },
      solution: { 'TX.current': 0.02, 'RC.resistance': 350 },
    },
  ],
});
