import { defineCircuit } from '../../engine';

/**
 * 17.2: the staircase project. Two three-way switches ("paralelos") as in
 * lesson 7.6, and a presence sensor at the landing whose contact is wired in
 * parallel with the switch system: from the phase to the lamp return. The
 * lamp lights when the switches agree or when the sensor sees someone,
 * and the switches keep working with the sensor off. 12 W lamp. Goals checked
 * in ./m17.test.ts.
 */
export default defineCircuit({
  id: 'm17/escada-sensor',
  title: 'Escada com dois interruptores paralelos e sensor de presença',
  description:
    'A rede de 127 V alimenta, por um disjuntor de 10 A, o comum do interruptor paralelo de baixo da escada. Os dois viajantes ligam os bornes 1 e 2 dos dois interruptores, e do comum do interruptor de cima sai o retorno para a lâmpada de 12 W. Um sensor de presença, no patamar, tem o contato ligado entre a fase e o mesmo retorno, em paralelo com os interruptores: quando ele detecta alguém, acende a lâmpada sozinho, qualquer que seja a posição dos interruptores. O neutro vai direto à lâmpada (e ao sensor, que precisa dele para funcionar).',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    { id: 'R', type: 'mains', at: [0, 14], label: 'Rede 127 V', params: { voltage: 127 } },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [2, 12],
        [5, 12],
      ],
    },
    {
      id: 'DJ',
      type: 'breaker',
      a: [5, 12],
      b: [5, 6],
      label: 'Disjuntor 10 A',
      params: { rating: 10, curve: 'B' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [5, 6],
        [9, 6],
      ],
    },
    // com (9,6), nc = borne 1 (15,4), no = borne 2 (15,8)
    {
      id: 'S1',
      type: 'switch-spdt',
      at: [12, 6],
      label: 'Interruptor de baixo',
      control: { param: 'actuated', label: 'Interruptor de baixo', kind: 'toggle' },
    },
    {
      id: 'WV1',
      type: 'wire',
      label: 'Viajante 1',
      points: [
        [15, 4],
        [25, 4],
      ],
    },
    {
      id: 'WV2',
      type: 'wire',
      label: 'Viajante 2',
      points: [
        [15, 8],
        [25, 8],
      ],
    },
    // Mirrored: borne 1 (25,4), borne 2 (25,8), com (31,6)
    {
      id: 'S2',
      type: 'switch-spdt',
      at: [28, 6],
      flip: true,
      label: 'Interruptor de cima',
      control: { param: 'actuated', label: 'Interruptor de cima', kind: 'toggle' },
    },
    {
      id: 'WR',
      type: 'wire',
      label: 'Retorno',
      points: [
        [31, 6],
        [36, 6],
      ],
    },
    {
      id: 'L1',
      type: 'lamp',
      a: [36, 6],
      b: [36, 14],
      label: 'Lâmpada 12 W',
      params: { voltage: 127, power: 12 },
    },
    {
      id: 'WP',
      type: 'wire',
      label: 'Fase para o sensor',
      points: [
        [9, 6],
        [9, 0],
        [30, 0],
      ],
    },
    {
      id: 'PS',
      type: 'switch',
      a: [30, 0],
      b: [34, 0],
      label: 'Sensor de presença (contato)',
      params: { closed: false },
      control: { param: 'closed', label: 'Sensor detectou alguém', kind: 'toggle' },
    },
    {
      id: 'WS',
      type: 'wire',
      label: 'Retorno do sensor',
      points: [
        [34, 0],
        [36, 0],
        [36, 6],
      ],
    },
    {
      id: 'WN',
      type: 'wire',
      label: 'Neutro',
      points: [
        [2, 14],
        [36, 14],
      ],
    },
  ],
  probes: [
    { id: 'VL', kind: 'voltage', plus: 'L1.a', minus: 'L1.b', label: 'Tensão na lâmpada' },
    { id: 'IL', kind: 'current', element: 'L1', label: 'Corrente na lâmpada' },
  ],
  goals: [
    {
      id: 'acesa',
      description:
        'Com os dois interruptores na mesma posição, a lâmpada acende com cerca de 0,09 A.',
      check: { readout: 'L1.current', op: 'between', value: [0.085, 0.1] },
    },
    {
      id: 'apaga',
      description: 'Mude um interruptor: a lâmpada apaga.',
      check: { readout: 'L1.brightness', op: '<', value: 0.01 },
      solution: { 'S1.actuated': true },
    },
    {
      id: 'sensor',
      description: 'Com a lâmpada apagada pelos interruptores, o sensor acende a lâmpada sozinho.',
      check: { readout: 'L1.brightness', op: '>', value: 0.9 },
      solution: { 'S1.actuated': true, 'PS.closed': true },
    },
    {
      id: 'sensor-sem-curto',
      description:
        'Com o sensor e os interruptores fechando ao mesmo tempo, nada desarma: os dois só ligam a fase ao retorno.',
      check: { readout: 'DJ.tripped', op: '==', value: false },
      solution: { 'PS.closed': true },
    },
  ],
  scene3d: {
    scene: 'escada',
    bindings: {
      lamp: 'L1.brightness',
      low: 'S1.actuated',
      high: 'S2.actuated',
      presence: 'PS.closed',
    },
  },
});
