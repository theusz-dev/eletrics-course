import { defineCircuit } from '../../engine';

/**
 * 22.1: the headlight circuit drawn the way a car schematic is read, with
 * lines 30, 15 and 31, relay terminals 30/85/86/87, a harness connector and
 * the ground point. The student follows the path with a voltmeter and finds
 * an open connector pin or a bad ground.
 */
export default defineCircuit({
  id: 'm22/esquema-do-farol',
  title: 'Seguindo o farol no esquema',
  description:
    'Esquema do farol de um carro de 12 V. A linha 30 sai direto do positivo da bateria e passa pelo fusível F1, de 15 A, até o terminal 30 do relé K1. A chave de ignição leva a linha 15, que passa pelo fusível F2, de 7,5 A, e pela chave de luz até o terminal 86, da bobina; o terminal 85 vai à linha 31, a massa. Do terminal 87 do relé, um pino do conector X1 alimenta os dois faróis de 55 W, que voltam pelo ponto de massa G1 até o negativo da bateria.',
  analysis: { kind: 'transient', dt: 5e-4, speed: 1 },
  elements: [
    {
      id: 'B1',
      type: 'battery',
      a: [0, 0],
      b: [0, 24],
      label: 'Bateria 12 V',
      params: { voltage: 12.6, resistance: 0.01 },
    },
    {
      id: 'L30',
      type: 'wire',
      points: [
        [0, 0],
        [6, 0],
        [20, 0],
      ],
    },
    {
      id: 'S15',
      type: 'switch',
      a: [6, 0],
      b: [6, 6],
      label: 'Ignição (30→15)',
      control: { param: 'closed', label: 'Chave de ignição ligada (linha 15)', kind: 'toggle' },
    },
    {
      id: 'F2',
      type: 'fuse',
      a: [6, 6],
      b: [12, 6],
      label: 'F2 7,5 A',
      params: { rating: 7.5 },
    },
    {
      id: 'S1',
      type: 'switch',
      a: [12, 6],
      b: [18, 6],
      label: 'Chave de luz',
      control: { param: 'closed', label: 'Chave de luz', kind: 'toggle' },
    },
    {
      id: 'W86',
      type: 'wire',
      points: [
        [18, 6],
        [32, 6],
        [32, 8],
      ],
    },
    {
      id: 'F1',
      type: 'fuse',
      a: [20, 0],
      b: [26, 0],
      label: 'F1 15 A',
      params: { rating: 15 },
    },
    {
      id: 'W30',
      type: 'wire',
      points: [
        [26, 0],
        [28, 0],
        [28, 8],
      ],
    },
    {
      id: 'K1',
      type: 'relay-spdt',
      at: [30, 10],
      rot: 180,
      label: 'Relé K1',
      params: { coilVoltage: 12, coilResistance: 80, coilInductance: 0.05, contactRating: 30 },
    },
    {
      id: 'W85',
      type: 'wire',
      points: [
        [32, 12],
        [32, 24],
      ],
    },
    {
      id: 'X1',
      type: 'resistor',
      a: [27, 12],
      b: [27, 16],
      label: 'Conector X1',
      params: { resistance: 0.002, watts: 50 },
      control: {
        param: 'resistance',
        label: 'Pino do conector X1',
        kind: 'select',
        options: [
          { value: 0.002, label: 'Encaixado e limpo' },
          { value: 1e7, label: 'Pino recuado (circuito aberto)' },
        ],
      },
    },
    {
      id: 'W87',
      type: 'wire',
      points: [
        [27, 16],
        [21, 16],
      ],
    },
    {
      id: 'E1',
      type: 'lamp',
      a: [27, 16],
      b: [27, 21],
      label: 'Farol esquerdo',
      params: { voltage: 12, power: 55 },
    },
    {
      id: 'E2',
      type: 'lamp',
      a: [21, 16],
      b: [21, 21],
      label: 'Farol direito',
      params: { voltage: 12, power: 55 },
    },
    {
      id: 'WM',
      type: 'wire',
      points: [
        [21, 21],
        [27, 21],
      ],
    },
    {
      id: 'G1',
      type: 'resistor',
      a: [27, 21],
      b: [27, 24],
      label: 'Massa G1',
      params: { resistance: 0.002, watts: 100 },
      control: {
        param: 'resistance',
        label: 'Ponto de massa G1',
        kind: 'select',
        options: [
          { value: 0.002, label: 'Limpo e apertado' },
          { value: 0.5, label: 'Oxidado e frouxo' },
        ],
      },
    },
    {
      id: 'L31',
      type: 'wire',
      points: [
        [0, 24],
        [27, 24],
        [32, 24],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 24] },
  ],
  probes: [
    { id: 'V30', kind: 'voltage', plus: 'K1.com', minus: 'B1.b', label: 'Relé, terminal 30' },
    { id: 'V86', kind: 'voltage', plus: 'K1.coil2', minus: 'B1.b', label: 'Relé, terminal 86' },
    { id: 'V87', kind: 'voltage', plus: 'K1.no', minus: 'B1.b', label: 'Relé, terminal 87' },
    { id: 'VF', kind: 'voltage', plus: 'E1.a', minus: 'E1.b', label: 'Nos terminais do farol' },
    { id: 'VM', kind: 'voltage', plus: 'G1.a', minus: 'B1.b', label: 'Queda na massa G1' },
    { id: 'IF', kind: 'current', element: 'F1', label: 'Corrente no fusível F1' },
  ],
  goals: [
    {
      id: 'linha-30',
      description: 'Com tudo desligado, o terminal 30 do relé já tem tensão: é linha 30.',
      check: { readout: 'V30', op: 'between', value: [12.5, 12.7] },
      at: 0.1,
    },
    {
      id: 'linha-15',
      description: 'Com a chave de luz ligada e a ignição desligada, o relé não recebe nada no 86.',
      check: { readout: 'V86', op: 'between', value: [-0.1, 0.1] },
      solution: { 'S1.closed': true },
      at: 0.2,
    },
    {
      id: 'acender',
      description: 'Ignição e chave de luz ligadas: os faróis acendem, com uns 9 A em F1.',
      check: { readout: 'IF', op: 'between', value: [8.8, 9.6] },
      solution: { 'S15.closed': true, 'S1.closed': true },
      at: 1,
    },
    {
      id: 'conector-87',
      description: 'Com o pino de X1 aberto, há tensão no terminal 87.',
      check: { readout: 'V87', op: 'between', value: [12.4, 12.7] },
      solution: { 'S15.closed': true, 'S1.closed': true, 'X1.resistance': 1e7 },
      at: 1,
    },
    {
      id: 'conector-farol',
      description: 'Com o pino de X1 aberto, não chega tensão ao farol.',
      check: { readout: 'VF', op: 'between', value: [-0.1, 0.1] },
      solution: { 'S15.closed': true, 'S1.closed': true, 'X1.resistance': 1e7 },
      at: 1,
    },
    {
      id: 'massa',
      description: 'Com a massa G1 ruim, uns 3 V ficam no ponto de massa.',
      check: { readout: 'VM', op: 'between', value: [2.5, 4.5] },
      solution: { 'S15.closed': true, 'S1.closed': true, 'G1.resistance': 0.5 },
      at: 1,
    },
  ],
  scene3d: {
    scene: 'farol',
    bindings: {
      left: 'E1.brightness',
      right: 'E2.brightness',
      relay: 'K1.closed',
      blown: 'F1.blown',
    },
  },
});
