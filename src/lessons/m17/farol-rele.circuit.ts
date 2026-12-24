import { defineCircuit } from '../../engine';

/**
 * 17.5: the headlights of a car through a relay. The battery feeds the relay
 * contact and the two 55 W lamps through a 15 A blade fuse; the switch on
 * the dashboard only carries the relay coil current. The chassis is the
 * return (negative). A short in the harness after the fuse blows it.
 */
export default defineCircuit({
  id: 'm17/farol-rele',
  title: 'Farol do carro com relé e fusível',
  description:
    'A bateria de 12 V do carro tem o negativo ligado à carroceria (a massa). O positivo passa por um fusível de lâmina de 15 A e chega ao comum do relé e à chave de luz do painel. A chave do painel liga só a bobina do relé, de 80 Ω, à massa. O contato normalmente aberto do relé liga os dois faróis de 55 W, em paralelo, com o retorno pela massa. Uma chave extra simula um fio do chicote descascado encostando na carroceria depois do fusível.',
  analysis: { kind: 'transient', dt: 2e-4, speed: 1 },
  elements: [
    {
      id: 'B1',
      type: 'battery',
      a: [0, 2],
      b: [0, 20],
      label: 'Bateria 12 V',
      params: { voltage: 12.6, resistance: 0.01 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 2],
        [4, 2],
      ],
    },
    {
      id: 'F1',
      type: 'fuse',
      a: [4, 2],
      b: [10, 2],
      label: 'Fusível 15 A',
      params: { rating: 15 },
      control: {
        param: 'rating',
        label: 'Fusível do farol',
        kind: 'select',
        options: [
          { value: 15, label: '15 A (o do manual)' },
          { value: 5, label: '5 A (pequeno demais)' },
        ],
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [10, 2],
        [18, 2],
        [30, 2],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [18, 2],
        [18, 8],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [30, 2],
      b: [30, 8],
      label: 'Chave do painel',
      control: { param: 'closed', label: 'Chave de luz do painel', kind: 'toggle' },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [30, 8],
        [22, 8],
      ],
    },
    {
      id: 'K1',
      type: 'relay-spdt',
      at: [20, 10],
      rot: 180,
      label: 'Relé do farol',
      params: { coilVoltage: 12, coilResistance: 80, coilInductance: 0.05, contactRating: 30 },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [22, 12],
        [22, 20],
      ],
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [17, 12],
        [17, 14],
        [12, 14],
        [6, 14],
      ],
    },
    {
      id: 'L1',
      type: 'lamp',
      a: [12, 14],
      b: [12, 20],
      label: 'Farol esquerdo',
      params: { voltage: 12, power: 55 },
    },
    {
      id: 'L2',
      type: 'lamp',
      a: [6, 14],
      b: [6, 20],
      label: 'Farol direito',
      params: { voltage: 12, power: 55 },
    },
    {
      id: 'CC',
      type: 'switch',
      a: [17, 14],
      b: [17, 20],
      label: 'Fio na carroceria',
      control: {
        param: 'closed',
        label: 'Fio do farol encostado na carroceria (curto)',
        kind: 'toggle',
      },
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [0, 20],
        [6, 20],
        [12, 20],
        [17, 20],
        [22, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 20] },
  ],
  probes: [
    { id: 'IF', kind: 'current', element: 'F1', label: 'Corrente no fusível' },
    { id: 'IS', kind: 'current', element: 'S1', label: 'Corrente na chave do painel' },
    { id: 'VL', kind: 'voltage', plus: 'L1.a', minus: 'L1.b', label: 'Tensão no farol' },
  ],
  goals: [
    {
      id: 'acender',
      description:
        'Ligue a chave do painel: o relé atraca e os dois faróis acendem, com uns 9 A no fusível.',
      check: { readout: 'IF', op: 'between', value: [8.5, 9.8] },
      solution: { 'S1.closed': true },
      at: 1,
    },
    {
      id: 'chave-leve',
      description: 'A chave do painel só leva a corrente da bobina do relé, uns 0,15 A.',
      check: { readout: 'IS', op: 'between', value: [0.14, 0.17] },
      solution: { 'S1.closed': true },
      at: 1,
    },
    {
      id: 'fusivel-pequeno',
      description:
        'Com um fusível de 5 A no lugar do de 15 A, ele rompe logo que os faróis acendem.',
      check: { readout: 'F1.blown', op: '==', value: true },
      solution: { 'S1.closed': true, 'F1.rating': 5 },
      at: 3,
    },
    {
      id: 'curto',
      description:
        'Com o fio do farol encostado na carroceria, o fusível rompe e protege o chicote.',
      check: { readout: 'F1.blown', op: '==', value: true },
      solution: { 'S1.closed': true, 'CC.closed': true },
      at: 1,
    },
  ],
  scene3d: {
    scene: 'farol',
    bindings: {
      left: 'L1.brightness',
      right: 'L2.brightness',
      relay: 'K1.closed',
      blown: 'F1.blown',
      short: 'CC.closed',
    },
  },
});
