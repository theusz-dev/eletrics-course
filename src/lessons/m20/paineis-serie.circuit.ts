import { defineCircuit } from '../../engine';

/**
 * 20.2: two 330 W panels in series into an adjustable load. A shadow along the
 * bottom of panel 2 reaches its three groups of cells, so the panel gives in:
 * its bypass diodes carry the current of panel 1.
 */
export default defineCircuit({
  id: 'm20/paineis-serie',
  title: 'Dois painéis em série',
  description:
    'Dois painéis solares de 330 W ligados em série, o positivo de um no negativo do outro, alimentam uma carga ajustável. As tensões dos painéis se somam e a corrente é a mesma nos dois. Dá para mudar a carga e pôr uma sombra na faixa de baixo do painel 2.',
  analysis: { kind: 'dc' },
  elements: [
    { id: 'P1', type: 'solar-panel', a: [0, 0], b: [0, 10], label: 'Painel 1' },
    {
      id: 'P2',
      type: 'solar-panel',
      a: [0, 10],
      b: [0, 20],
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
        [0, 0],
        [20, 0],
        [20, 4],
      ],
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [20, 4],
      b: [20, 16],
      label: 'Carga',
      params: { resistance: 6.9, watts: 2000 },
      control: {
        param: 'resistance',
        label: 'Carga',
        kind: 'slider',
        min: 0.5,
        max: 20,
        step: 0.1,
        unit: 'Ω',
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [20, 16],
        [20, 20],
        [0, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 20] },
  ],
  probes: [
    { id: 'VS', kind: 'voltage', plus: 'RL.a', minus: 'GND', label: 'Tensão do conjunto' },
    { id: 'IS', kind: 'current', element: 'RL', label: 'Corrente' },
    { id: 'PS', kind: 'power', element: 'RL', label: 'Potência na carga' },
    { id: 'V2', kind: 'voltage', plus: 'P2.a', minus: 'P2.b', label: 'Tensão do painel 2' },
  ],
  goals: [
    {
      id: 'potencia',
      description: 'Com 6,9 Ω de carga, os dois painéis entregam cerca de 660 W.',
      check: { readout: 'PS', op: 'between', value: [655, 667] },
    },
    {
      id: 'sombra',
      description: 'Ponha a sombra total no painel 2 e veja a potência cair para cerca de 200 W.',
      check: { readout: 'PS', op: 'between', value: [194, 204] },
      solution: { 'P2.shade': 1 },
    },
    {
      id: 'nova-carga',
      description: 'Com a sombra, ajuste a carga para perto de 3,3 Ω e recupere mais de 300 W.',
      check: { readout: 'PS', op: 'between', value: [310, 322] },
      solution: { 'P2.shade': 1, 'RL.resistance': 3.3 },
    },
  ],
});
