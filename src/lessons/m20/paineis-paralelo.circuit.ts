import { defineCircuit } from '../../engine';

/**
 * 20.2: the same two 330 W panels of `paineis-serie`, now in parallel. The
 * shadow on panel 2 only takes away the current of panel 2.
 */
export default defineCircuit({
  id: 'm20/paineis-paralelo',
  title: 'Dois painéis em paralelo',
  description:
    'Dois painéis solares de 330 W ligados em paralelo, positivo com positivo e negativo com negativo, alimentam uma carga ajustável. As correntes dos painéis se somam e a tensão é a mesma nos dois. Dá para mudar a carga e pôr uma sombra na faixa de baixo do painel 2.',
  analysis: { kind: 'dc' },
  elements: [
    { id: 'P1', type: 'solar-panel', a: [0, 4], b: [0, 16], label: 'Painel 1' },
    {
      id: 'P2',
      type: 'solar-panel',
      a: [12, 4],
      b: [12, 16],
      label: 'Painel 2',
      params: { shadedGroups: 3 },
      control: {
        param: 'shade',
        label: 'Sombra na faixa de baixo do painel 2',
        kind: 'slider',
        min: 0,
        max: 1,
        step: 0.05,
      },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 4],
        [0, 0],
        [12, 0],
        [24, 0],
        [24, 4],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [12, 0],
        [12, 4],
      ],
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [24, 4],
      b: [24, 16],
      label: 'Carga',
      params: { resistance: 1.7, watts: 2000 },
      control: {
        param: 'resistance',
        label: 'Carga',
        kind: 'slider',
        min: 0.5,
        max: 10,
        step: 0.1,
        unit: 'Ω',
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [24, 16],
        [24, 20],
        [12, 20],
        [0, 20],
        [0, 16],
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [12, 16],
        [12, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 20] },
  ],
  probes: [
    { id: 'VS', kind: 'voltage', plus: 'RL.a', minus: 'GND', label: 'Tensão do conjunto' },
    { id: 'IS', kind: 'current', element: 'RL', label: 'Corrente' },
    { id: 'PS', kind: 'power', element: 'RL', label: 'Potência na carga' },
    { id: 'I2', kind: 'current', element: 'P2', label: 'Corrente do painel 2' },
  ],
  goals: [
    {
      id: 'potencia',
      description: 'Com 1,7 Ω de carga, os dois painéis entregam cerca de 660 W.',
      check: { readout: 'PS', op: 'between', value: [655, 667] },
    },
    {
      id: 'sombra',
      description:
        'Ponha a sombra total no painel 2: a corrente dele quase some, mas a potência fica perto de 260 W.',
      check: { readout: 'PS', op: 'between', value: [252, 264] },
      solution: { 'P2.shade': 1 },
    },
    {
      id: 'nova-carga',
      description: 'Com a sombra, ajuste a carga para 3 Ω e chegue a perto de 385 W.',
      check: { readout: 'PS', op: 'between', value: [378, 392] },
      solution: { 'P2.shade': 1, 'RL.resistance': 3 },
    },
  ],
});
