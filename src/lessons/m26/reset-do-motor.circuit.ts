import { defineCircuit } from '../../engine';

/**
 * 26.7: four AA cells feed the motor and, by the same wires, the
 * microcontroller. When the motor starts it draws its stall current for a
 * moment; with worn cells (high internal resistance) the shared supply dips
 * below the chip's limit and it restarts. The classic fix is a Schottky
 * diode and a large capacitor that feed only the logic: the diode keeps the
 * capacitor from emptying into the motor.
 */
export default defineCircuit({
  id: 'm26/reset-do-motor',
  title: 'O motor que reinicia o microcontrolador',
  description:
    'Quatro pilhas AA alimentam um motor com redução, pela chave S1, e um microcontrolador que pisca um LED e conta quantas vezes reiniciou. Entre as pilhas e o microcontrolador há um diodo Schottky com um jumper em paralelo, S2, que o deixa em curto quando fechado. Depois do diodo, a chave S3 liga um capacitor eletrolítico de 2.200 µF ao terra. Com S2 fechado e S3 aberta, a partida do motor derruba a tensão de todo o circuito; com S2 aberto e S3 fechada, o capacitor segura a tensão do microcontrolador durante a partida.',
  analysis: { kind: 'transient', dt: 1e-4, speed: 0.25 },
  elements: [
    {
      id: 'B1',
      type: 'battery',
      a: [0, 4],
      b: [0, 16],
      label: '4 pilhas AA',
      params: { voltage: 5.2, resistance: 1.6 },
      control: {
        param: 'resistance',
        label: 'Estado das pilhas',
        kind: 'select',
        options: [
          { value: 0.4, label: 'Novas (resistência interna 0,4 Ω no total)' },
          { value: 1.6, label: 'Gastas (1,6 Ω no total)' },
        ],
      },
    },
    { id: 'G1', type: 'ground', at: [0, 16] },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 4],
        [0, 0],
        [10, 0],
        [16, 0],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [10, 0],
      b: [10, 6],
      label: 'S1',
      params: { closed: false },
      control: { param: 'closed', label: 'S1 (ligar o motor)', kind: 'toggle' },
    },
    {
      id: 'M1',
      type: 'dc-motor',
      a: [10, 6],
      b: [10, 14],
      label: 'Motor',
      params: {
        resistance: 2,
        inductance: 0.001,
        ke: 0.01,
        kt: 0.01,
        inertia: 4e-6,
        friction: 2e-7,
        load: 0.0015,
        ratedCurrent: 0.6,
      },
    },
    { id: 'G2', type: 'ground', at: [10, 14] },
    {
      id: 'D1',
      type: 'diode',
      a: [16, 0],
      b: [22, 0],
      label: 'D1',
      params: { model: 'schottky' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [16, 0],
        [16, -4],
      ],
    },
    {
      id: 'S2',
      type: 'switch',
      a: [16, -4],
      b: [22, -4],
      label: 'S2',
      params: { closed: true },
      control: { param: 'closed', label: 'S2 (jumper sobre o diodo)', kind: 'toggle' },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [22, -4],
        [22, 0],
        [28, 0],
        [34, 0],
        [34, 1],
      ],
    },
    {
      id: 'S3',
      type: 'switch',
      a: [28, 0],
      b: [28, 5],
      label: 'S3',
      params: { closed: false },
      control: { param: 'closed', label: 'S3 (capacitor de 2.200 µF)', kind: 'toggle' },
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [28, 5],
      b: [28, 11],
      label: 'C1',
      params: { capacitance: 0.0022, voltage: 16, polarized: true, ic: 0 },
    },
    { id: 'G3', type: 'ground', at: [28, 11] },
    {
      id: 'U1',
      type: 'mcu',
      at: [34, 3],
      label: 'Micro',
      params: { firmware: 'm26/contador-de-reinicios' },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [34, 5],
        [34, 8],
      ],
    },
    { id: 'G4', type: 'ground', at: [34, 8] },
    {
      id: 'R1',
      type: 'resistor',
      a: [40, 3],
      b: [46, 3],
      label: 'R1',
      params: { resistance: 330 },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [46, 3],
        [48, 3],
      ],
    },
    {
      id: 'L1',
      type: 'led',
      a: [48, 3],
      b: [48, 9],
      label: 'Vivo',
      params: { color: 'green' },
    },
    { id: 'G5', type: 'ground', at: [48, 9] },
  ],
  probes: [
    { id: 'VB', kind: 'voltage', plus: 'B1.a', minus: 'GND', label: 'Tensão nas pilhas' },
    {
      id: 'VU',
      kind: 'voltage',
      plus: 'U1.vcc',
      minus: 'GND',
      label: 'Tensão no microcontrolador',
    },
    { id: 'IM', kind: 'current', element: 'M1', label: 'Corrente no motor' },
  ],
  goals: [
    {
      id: 'protegido',
      description:
        'Abra S2, feche S3 e ligue o motor: o microcontrolador não reinicia nenhuma vez.',
      check: { readout: 'U1.reinicios', op: '==', value: 0 },
      solution: { 'S2.closed': false, 'S3.closed': true, 'S1.closed': true },
      at: 1.5,
    },
  ],
});
