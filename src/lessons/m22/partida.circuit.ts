import { defineCircuit } from '../../engine';

/**
 * 22.2: cranking a car. The battery, both thick cables (positive and ground)
 * and the starter with its solenoid; the student can weaken the battery or
 * corrode a cable and measure where the voltage goes.
 */
export default defineCircuit({
  id: 'm22/partida',
  title: 'Partida do motor',
  description:
    'Uma bateria de carro de 12 V e 60 Ah liga-se ao motor de partida por dois cabos grossos: o positivo, até o terminal 30, e o de massa, da carcaça de volta ao polo negativo. A chave de partida leva o positivo ao terminal 50, do solenoide. Você escolhe o estado da bateria e de cada cabo e mede a tensão na bateria e a queda em cada cabo enquanto o motor gira.',
  analysis: { kind: 'transient', dt: 5e-4, speed: 0.25 },
  elements: [
    {
      id: 'B1',
      type: 'car-battery',
      a: [0, 0],
      b: [0, 18],
      label: 'Bateria',
      control: [
        {
          param: 'health',
          label: 'Saúde da bateria',
          kind: 'select',
          options: [
            { value: 1, label: 'Boa (nova)' },
            { value: 0.3, label: 'Cansada (30 % do CCA)' },
          ],
        },
        {
          param: 'soc',
          label: 'Carga da bateria',
          kind: 'select',
          options: [
            { value: 1, label: 'Cheia' },
            { value: 0.5, label: 'Pela metade' },
          ],
        },
      ],
    },
    {
      id: 'RP',
      type: 'resistor',
      a: [0, 0],
      b: [14, 0],
      label: 'Cabo positivo',
      params: { resistance: 0.001, watts: 5000 },
      control: {
        param: 'resistance',
        label: 'Cabo e borne positivo',
        kind: 'select',
        options: [
          { value: 0.001, label: 'Limpo e apertado' },
          { value: 0.015, label: 'Borne oxidado' },
        ],
      },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [14, 0],
        [24, 0],
      ],
    },
    {
      id: 'S1',
      type: 'push-button',
      a: [0, 0],
      b: [0, -8],
      label: 'Chave',
      control: { param: 'pressed', label: 'Girar a chave (partida)', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [0, -8],
        [12, -8],
        [12, 3],
        [20, 3],
      ],
    },
    {
      id: 'M1',
      type: 'starter-motor',
      at: [24, 4],
      label: 'Motor de partida',
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [24, 8],
        [24, 18],
        [14, 18],
      ],
    },
    {
      id: 'RN',
      type: 'resistor',
      a: [14, 18],
      b: [0, 18],
      label: 'Cabo de massa',
      params: { resistance: 0.001, watts: 5000 },
      control: {
        param: 'resistance',
        label: 'Cabo de massa',
        kind: 'select',
        options: [
          { value: 0.001, label: 'Limpo e apertado' },
          { value: 0.05, label: 'Parafuso frouxo e oxidado' },
        ],
      },
    },
    { id: 'G', type: 'ground', at: [0, 18] },
  ],
  probes: [
    {
      id: 'VB',
      kind: 'voltage',
      plus: 'B1.a',
      minus: 'B1.b',
      label: 'Tensão nos polos da bateria',
    },
    { id: 'QP', kind: 'voltage', plus: 'RP.a', minus: 'RP.b', label: 'Queda no cabo positivo' },
    { id: 'QN', kind: 'voltage', plus: 'RN.a', minus: 'RN.b', label: 'Queda no cabo de massa' },
    { id: 'IM', kind: 'current', element: 'RP', label: 'Corrente no cabo grosso' },
  ],
  goals: [
    {
      id: 'repouso',
      description: 'Sem girar a chave, a bateria cheia mostra 12,65 V.',
      check: { readout: 'VB', op: 'between', value: [12.6, 12.7] },
      at: 0.1,
    },
    {
      id: 'pegou',
      description: 'Com tudo em ordem, o motor pega.',
      check: { readout: 'M1.started', op: '==', value: true },
      solution: { 'S1.pressed': true },
      at: 2,
    },
    {
      id: 'tec-tec',
      description:
        'Com a bateria cansada e pela metade, o solenoide bate várias vezes e o motor não pega.',
      check: { readout: 'M1.clicks', op: '>', value: 5 },
      solution: { 'S1.pressed': true, 'B1.health': 0.3, 'B1.soc': 0.5 },
      at: 2,
    },
    {
      id: 'borne',
      description: 'Com o borne positivo oxidado, cerca de 4 V ficam no cabo positivo.',
      check: { readout: 'QP', op: 'between', value: [3.5, 4.3] },
      solution: { 'S1.pressed': true, 'RP.resistance': 0.015 },
      at: 0.5,
    },
    {
      id: 'massa',
      description: 'Com a massa ruim, o solenoide bate e o motor não pega.',
      check: { readout: 'M1.clicks', op: '>', value: 5 },
      solution: { 'S1.pressed': true, 'RN.resistance': 0.05 },
      at: 2,
    },
  ],
});
