import { defineCircuit } from '../../engine';

/** Choices of the floor under the sensor, shared by the lesson's circuits. */
export const SURFACE_OPTIONS = [
  { value: 0.9, label: 'Papel branco' },
  { value: 0.45, label: 'Cinza' },
  { value: 0.2, label: 'Madeira escura' },
  { value: 0.05, label: 'Fita isolante preta' },
];

/** Ambient infrared, as the photocurrent it adds (A). */
export const AMBIENT_OPTIONS = [
  { value: 0, label: 'Sala com luz de LED' },
  { value: 0.0003, label: 'Perto de uma janela' },
  { value: 0.003, label: 'Sol direto no chão' },
];

/**
 * 26.4: one channel of a line sensor module, as the cheap boards are built.
 * The infrared LED gets about 17 mA through 220 Ω; the phototransistor has a
 * 10 kΩ pull-up, so its collector sits near 0 V over white paper and near
 * 4 V over black tape. A comparator (a single-supply op amp here, standing
 * in for the usual dual comparator chip) checks that voltage against the
 * threshold set on a trimpot and lights the "line" LED over black.
 */
export default defineCircuit({
  id: 'm26/sensor-de-linha',
  title: 'Um canal do sensor de linha',
  description:
    'Uma fonte de 5 V alimenta um sensor infravermelho refletivo. O LED infravermelho do sensor recebe corrente por um resistor de 220 Ω e ilumina o chão. A luz refletida volta para o fototransistor, que tem um resistor de 10 kΩ até o positivo: quanto mais luz volta, mais corrente ele puxa e mais baixa fica a tensão no coletor. Sobre papel branco ela fica perto de 0 V; sobre fita preta, perto de 4 V. Um comparador alimentado com 5 V compara essa tensão com o limiar ajustado num trimpot de 10 kΩ e acende um LED indicador quando o sensor está sobre a linha preta. Dá para escolher a superfície, a altura do sensor e a luz ambiente.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [0, 4],
      b: [0, 20],
      label: '5 V',
      params: { voltage: 5 },
    },
    { id: 'G1', type: 'ground', at: [0, 20] },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 4],
        [0, 0],
        [6, 0],
        [16, 0],
        [22, 0],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [6, 0],
      b: [6, 8],
      label: 'R1',
      params: { resistance: 220 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [6, 8],
        [6, 11],
        [7, 11],
      ],
    },
    {
      id: 'S1',
      type: 'reflective-sensor',
      at: [10, 12],
      label: 'Sensor',
      params: { reflectance: 0.9, distance: 3, ambient: 0 },
      control: [
        {
          param: 'reflectance',
          label: 'Chão embaixo do sensor',
          kind: 'select',
          options: SURFACE_OPTIONS,
        },
        {
          param: 'distance',
          label: 'Altura do sensor sobre o chão',
          kind: 'slider',
          min: 1,
          max: 20,
          step: 0.5,
          unit: 'mm',
        },
        { param: 'ambient', label: 'Luz ambiente', kind: 'select', options: AMBIENT_OPTIONS },
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [7, 13],
        [7, 16],
      ],
    },
    { id: 'G2', type: 'ground', at: [7, 16] },
    {
      id: 'R2',
      type: 'resistor',
      a: [16, 0],
      b: [16, 8],
      label: 'R2',
      params: { resistance: 10000 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [16, 8],
        [16, 11],
        [13, 11],
      ],
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [13, 13],
        [13, 16],
      ],
    },
    { id: 'G3', type: 'ground', at: [13, 16] },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [16, 11],
        [16, 13],
        [25, 13],
      ],
    },
    {
      id: 'P1',
      type: 'trimpot',
      at: [22, 4],
      rot: 90,
      label: 'Limiar',
      params: { resistance: 10000, position: 0.5 },
      control: {
        param: 'position',
        label: 'Trimpot do limiar',
        kind: 'slider',
        min: 0,
        max: 1,
        step: 0.05,
      },
    },
    { id: 'G4', type: 'ground', at: [22, 8] },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [25, 4],
        [25, 11],
      ],
    },
    {
      id: 'U1',
      type: 'opamp',
      at: [28, 12],
      label: 'Comparador',
      params: { vcc: 5, vee: 0, headroom: 0.2, offset: 0 },
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [31, 12],
        [34, 12],
      ],
    },
    {
      id: 'R3',
      type: 'resistor',
      a: [34, 12],
      b: [40, 12],
      label: 'R3',
      params: { resistance: 330 },
    },
    {
      id: 'W9',
      type: 'wire',
      points: [
        [40, 12],
        [42, 12],
      ],
    },
    {
      id: 'L1',
      type: 'led',
      a: [42, 12],
      b: [42, 18],
      label: 'Linha',
      params: { color: 'red' },
    },
    { id: 'G5', type: 'ground', at: [42, 18] },
  ],
  probes: [
    { id: 'VS', kind: 'voltage', plus: 'S1.c', minus: 'GND', label: 'Saída do fototransistor' },
    { id: 'VT', kind: 'voltage', plus: 'P1.w', minus: 'GND', label: 'Limiar' },
    { id: 'IC', kind: 'current', element: 'R2', label: 'Corrente do fototransistor' },
  ],
  goals: [
    {
      id: 'preto',
      description: 'Ponha o sensor sobre a fita preta: o LED da linha acende.',
      check: { readout: 'L1.brightness', op: '>', value: 0.3 },
      solution: { 'S1.reflectance': 0.05 },
    },
  ],
});
