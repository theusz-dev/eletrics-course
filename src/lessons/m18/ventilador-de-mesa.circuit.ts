import { defineCircuit } from '../../engine';

/**
 * 18.3: a 127 V table fan. The four-pole motor has a permanent capacitor
 * (C1) and a thermal fuse buried in the winding; the speed keys choose how
 * many extra turns (the speed coil, L1) stay in series with it. The blades
 * load it with the square of the speed, and `load` is the friction of the
 * bushing: dried out, it stops the rotor, the winding heats at locked-rotor
 * current and the thermal fuse opens. The numbers the lesson quotes are
 * checked in ./m18.test.ts.
 */
export const SPEEDS = [
  { value: 1e-6, label: '3 (sem bobina de velocidade)' },
  { value: 0.4, label: '2 (parte da bobina)' },
  { value: 0.5, label: '1 (bobina inteira)' },
];
/** Friction of the bushing (N·m). */
export const BUSHING = [
  { value: 0, label: 'Lubrificada' },
  { value: 0.06, label: 'Seca (gira pesada)' },
  { value: 2, label: 'Travada' },
];

export default defineCircuit({
  id: 'm18/ventilador-de-mesa',
  title: 'Ventilador de mesa: velocidades, capacitor e bucha',
  description:
    'A tomada de 127 V alimenta o ventilador pela chave liga e desliga, pelo fusível térmico de 125 °C que fica dentro do enrolamento e pela bobina de velocidade, em série com o motor de quatro polos. O capacitor de 5 µF fica entre os dois enrolamentos. Na velocidade 3 a hélice gira a cerca de 1.650 rpm; na 2, a 1.100 rpm; na 1, a 790 rpm. Dá para trocar o capacitor por um fraco ou aberto e deixar a bucha do eixo seca ou travada. Com o motor parado e energizado na velocidade 3, o enrolamento esquenta e o fusível térmico abre em cerca de 40 segundos.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    { id: 'REDE', type: 'mains', at: [0, 16], label: 'Tomada 127 V', params: { voltage: 127 } },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [2, 14],
        [4, 14],
        [4, 2],
        [6, 2],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [6, 2],
      b: [11, 2],
      label: 'Liga/desliga',
      params: { closed: true },
      control: { param: 'closed', label: 'Ventilador ligado', kind: 'toggle' },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [11, 2],
        [16, 2],
      ],
    },
    {
      id: 'FT',
      type: 'thermal-fuse',
      a: [16, 2],
      b: [23, 2],
      label: 'Fusível térmico',
      params: { cutoff: 125, heater: 'M1' },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [23, 2],
        [30, 2],
      ],
    },
    {
      id: 'L1',
      type: 'inductor',
      a: [30, 2],
      b: [38, 2],
      label: 'Bobina de velocidade',
      params: { inductance: 1e-6, resistance: 1 },
      control: {
        param: 'inductance',
        label: 'Tecla de velocidade',
        kind: 'select',
        options: SPEEDS,
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [38, 2],
        [48, 2],
        [48, 7],
        [48, 13],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [44, 7],
        [44, 13],
      ],
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [44, 7],
      b: [48, 7],
      label: 'Capacitor',
      params: { capacitance: 5e-6, voltage: 250, acRated: true, fault: 'none' },
      control: {
        param: 'fault',
        label: 'Capacitor',
        kind: 'select',
        options: [
          { value: 'none', label: 'Bom (5 µF)' },
          { value: 'weak', label: 'Fraco (perdeu 70 %)' },
          { value: 'open', label: 'Aberto' },
        ],
      },
    },
    // Flipped: w1 (48,13), w2 (44,13), common (46,19).
    {
      id: 'M1',
      type: 'ac-motor-1ph-cap',
      at: [46, 16],
      flip: true,
      label: 'Motor',
      params: {
        power: 50,
        voltage: 127,
        poles: 4,
        inertia: 0.0015,
        load: 0,
        fanLoad: 0.28,
        cooling: 2,
      },
      control: { param: 'load', label: 'Bucha do eixo', kind: 'select', options: BUSHING },
    },
    {
      id: 'WN',
      type: 'wire',
      label: 'Neutro',
      points: [
        [2, 16],
        [38, 16],
        [38, 21],
        [46, 21],
        [46, 19],
      ],
    },
  ],
  probes: [
    { id: 'IM', kind: 'current', element: 'S1', label: 'Corrente do ventilador' },
    { id: 'VM', kind: 'voltage', plus: 'L1.b', minus: 'M1.common', label: 'Tensão no motor' },
  ],
  scene3d: {
    scene: 'ventilador-mesa',
    bindings: {
      rpm: 'M1.rpm',
      humming: 'M1.humming',
      blown: 'FT.blown',
      temperature: 'M1.temperature',
      coilVolts: 'L1.voltage',
      current: 'IM',
    },
  },
  goals: [
    {
      id: 'velocidade-3',
      description: 'Na velocidade 3, a hélice gira perto de 1.650 rpm.',
      check: { readout: 'M1.rpm', op: 'between', value: [1630, 1680] },
      at: 10,
    },
    {
      id: 'velocidade-1',
      description: 'Na velocidade 1, a hélice gira perto de 790 rpm.',
      check: { readout: 'M1.rpm', op: 'between', value: [770, 810] },
      at: 30,
      solution: { 'L1.inductance': 0.5 },
    },
    {
      id: 'bucha-seca',
      description: 'Com a bucha seca, o ventilador não parte na velocidade 1.',
      check: { readout: 'M1.humming', op: '==', value: true },
      at: 10,
      solution: { 'L1.inductance': 0.5, 'M1.load': 0.06 },
    },
    {
      id: 'fusivel-termico',
      description: 'Com o capacitor aberto, o motor zumbe e o fusível térmico abre.',
      check: { readout: 'FT.blown', op: '==', value: true },
      at: 50,
      solution: { 'C1.fault': 'open' },
    },
  ],
});
