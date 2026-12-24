import { defineCircuit } from '../../engine';

/**
 * 17.1: a 127 V ceiling fan with its wall control. The motor is a 16-pole
 * single-phase motor with a permanent capacitor (C1, 5 µF), like the one in
 * a gate operator but slow and flat; the blades load it with a torque that
 * grows with the square of the speed. The speed key of the control puts a
 * capacitor in series with the motor (none at high speed): the capacitor
 * drops part of the voltage, the torque falls and the blades settle at a
 * lower speed, with no resistor heating up. The changeover key swaps the
 * windings (ventilar/exaustar). The numbers the lesson quotes are checked in
 * ./m17.test.ts.
 */
export const FAN_SPEEDS = [
  { value: 1e-3, label: 'Alta (sem capacitor em série)' },
  { value: 18e-6, label: 'Média (capacitor de 18 µF em série)' },
  { value: 15e-6, label: 'Baixa (capacitor de 15 µF em série)' },
];

export default defineCircuit({
  id: 'm17/ventilador',
  title: 'Ventilador de teto com controle de parede',
  description:
    'A rede de 127 V alimenta, por um disjuntor de 10 A, o controle de parede do ventilador: uma chave liga e desliga, a chave de velocidade põe um capacitor em série com o motor (nenhum na velocidade alta, 18 µF na média e 15 µF na baixa) e a chave ventilar/exaustar escolhe qual enrolamento recebe a fase direto. O capacitor permanente do motor, de 5 µF, fica entre os dois enrolamentos, e o comum vai ao neutro. O motor tem 16 polos e as pás fazem uma carga que cresce com o quadrado da rotação. Na alta, ele gira perto de 380 rpm; na média, perto de 330 rpm; na baixa, perto de 240 rpm.',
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
        [5, 2],
        [8, 2],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [8, 2],
      b: [12, 2],
      label: 'Liga/desliga',
      params: { closed: true },
      control: { param: 'closed', label: 'Ventilador ligado', kind: 'toggle' },
    },
    {
      id: 'CV',
      type: 'capacitor',
      a: [12, 2],
      b: [16, 2],
      label: 'Capacitor de velocidade',
      params: { capacitance: 1e-3, voltage: 250, acRated: true, fault: 'none' },
      control: {
        param: 'capacitance',
        label: 'Velocidade',
        kind: 'select',
        options: FAN_SPEEDS,
      },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [16, 2],
        [18, 2],
      ],
    },
    // com (18,2), nc (24,0), no (24,4)
    {
      id: 'K1',
      type: 'switch-spdt',
      at: [21, 2],
      label: 'Ventilar/exaustar',
      params: { actuated: false },
      control: { param: 'actuated', label: 'Exaustar (sentido invertido)', kind: 'toggle' },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [24, 0],
        [36, 0],
        [36, 6],
        [36, 13],
      ],
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [24, 4],
        [32, 4],
        [32, 6],
        [32, 13],
      ],
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [32, 6],
      b: [36, 6],
      label: 'Capacitor do motor 5 µF',
      params: { capacitance: 5e-6, voltage: 250, acRated: true, fault: 'none' },
      control: {
        param: 'fault',
        label: 'Capacitor do motor',
        kind: 'select',
        options: [
          { value: 'none', label: 'Bom' },
          { value: 'weak', label: 'Fraco (perdeu 70 %)' },
          { value: 'open', label: 'Aberto' },
        ],
      },
    },
    // Flipped: w1 (36,13), w2 (32,13), common (34,19).
    {
      id: 'M1',
      type: 'ac-motor-1ph-cap',
      at: [34, 16],
      flip: true,
      label: 'Motor do ventilador',
      params: { power: 60, voltage: 127, poles: 16, inertia: 0.05, load: 0.05, fanLoad: 2 },
    },
    {
      id: 'WN',
      type: 'wire',
      label: 'Neutro',
      points: [
        [2, 14],
        [28, 14],
        [28, 21],
        [34, 21],
        [34, 19],
      ],
    },
  ],
  probes: [
    { id: 'IM', kind: 'current', element: 'M1', label: 'Corrente do ventilador' },
    {
      id: 'VM',
      kind: 'voltage',
      plus: 'K1.com',
      minus: 'M1.common',
      label: 'Tensão no motor',
    },
  ],
  goals: [
    {
      id: 'alta',
      description: 'Na velocidade alta, as pás giram perto de 380 rpm.',
      check: { readout: 'M1.rpm', op: 'between', value: [360, 400] },
      at: 20,
    },
    {
      id: 'media',
      description: 'Na média, perto de 330 rpm.',
      check: { readout: 'M1.rpm', op: 'between', value: [310, 350] },
      at: 20,
      solution: { 'CV.capacitance': 18e-6 },
    },
    {
      id: 'baixa',
      description: 'Na baixa, perto de 240 rpm.',
      check: { readout: 'M1.rpm', op: 'between', value: [215, 265] },
      at: 20,
      solution: { 'CV.capacitance': 15e-6 },
    },
    {
      id: 'exaustar',
      description: 'Na posição exaustar, as pás giram para o outro lado.',
      check: { readout: 'M1.rpm', op: '<', value: -360 },
      at: 20,
      solution: { 'K1.actuated': true },
    },
    {
      id: 'sem-capacitor',
      description: 'Com o capacitor do motor aberto, as pás não partem sozinhas.',
      check: { readout: 'M1.humming', op: '==', value: true },
      at: 3,
      solution: { 'C1.fault': 'open' },
    },
  ],
  scene3d: {
    scene: 'ventilador',
    bindings: {
      rpm: 'M1.rpm',
      humming: 'M1.humming',
      on: 'S1.closed',
    },
  },
});
