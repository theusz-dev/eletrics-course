import { defineCircuit } from '../../engine';
import { monitor } from './comum';

/** 23.3: inverting summer, a three channel mixer. */
export default defineCircuit({
  id: 'm23/mesa-de-som',
  title: 'Mesa de som de três canais',
  description:
    'Três fontes de áudio (melodia, bateria e voz), cada uma com um resistor de 10 kΩ, chegam juntas à entrada inversora de um amplificador operacional, cuja entrada não inversora está no terra. Um resistor de realimentação ajustável, de 10 kΩ no início, leva a saída de volta à entrada inversora: é o somador inversor. Um amplificador de potência com alto-falante permite ouvir a mistura.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    {
      id: 'V1',
      type: 'audio-source',
      a: [0, 4],
      b: [0, 10],
      label: 'Melodia',
      params: { signal: 'melodia', amplitude: 0.5 },
      control: {
        param: 'amplitude',
        label: 'Volume: melodia',
        kind: 'slider',
        min: 0,
        max: 1,
        step: 0.05,
        unit: 'V',
      },
    },
    { id: 'G9', type: 'ground', at: [0, 10] },
    {
      id: 'R1',
      type: 'resistor',
      a: [0, 4],
      b: [10, 4],
      label: 'R1',
      params: { resistance: 10000 },
    },
    {
      id: 'V2',
      type: 'audio-source',
      a: [0, 14],
      b: [0, 20],
      label: 'Bateria',
      params: { signal: 'bateria', amplitude: 0 },
      control: {
        param: 'amplitude',
        label: 'Volume: bateria',
        kind: 'slider',
        min: 0,
        max: 1,
        step: 0.05,
        unit: 'V',
      },
    },
    { id: 'G10', type: 'ground', at: [0, 20] },
    {
      id: 'R2',
      type: 'resistor',
      a: [0, 14],
      b: [10, 14],
      label: 'R2',
      params: { resistance: 10000 },
    },
    {
      id: 'V3',
      type: 'audio-source',
      a: [0, 24],
      b: [0, 30],
      label: 'Voz',
      params: { signal: 'voz', amplitude: 0 },
      control: {
        param: 'amplitude',
        label: 'Volume: voz',
        kind: 'slider',
        min: 0,
        max: 1,
        step: 0.05,
        unit: 'V',
      },
    },
    { id: 'G11', type: 'ground', at: [0, 30] },
    {
      id: 'R3',
      type: 'resistor',
      a: [0, 24],
      b: [10, 24],
      label: 'R3',
      params: { resistance: 10000 },
    },
    {
      id: 'W12',
      type: 'wire',
      points: [
        [10, 4],
        [10, 14],
      ],
    },
    {
      id: 'W13',
      type: 'wire',
      points: [
        [10, 14],
        [10, 24],
      ],
    },
    {
      id: 'W14',
      type: 'wire',
      points: [
        [10, 13],
        [10, 14],
      ],
    },
    {
      id: 'W15',
      type: 'wire',
      points: [
        [10, 13],
        [13, 13],
      ],
    },
    { id: 'U1', type: 'opamp', at: [16, 14], label: 'Somador', params: { vcc: 12, vee: -12 } },
    { id: 'G16', type: 'ground', at: [13, 15] },
    {
      id: 'RF',
      type: 'resistor',
      a: [13, 8],
      b: [19, 8],
      label: 'RF',
      params: { resistance: 10000 },
      control: {
        param: 'resistance',
        label: 'Ganho geral (resistor RF)',
        kind: 'slider',
        min: 1000,
        max: 100000,
        log: true,
        unit: 'Ω',
      },
    },
    {
      id: 'W17',
      type: 'wire',
      points: [
        [13, 8],
        [13, 13],
      ],
    },
    {
      id: 'W18',
      type: 'wire',
      points: [
        [19, 8],
        [19, 14],
      ],
    },
    {
      id: 'W19',
      type: 'wire',
      points: [
        [19, 14],
        [23, 14],
      ],
    },
    ...monitor(23, 14, 6),
  ],
  probes: [
    { id: 'VOUT', kind: 'voltage', plus: 'U1.out', minus: 'GND', label: 'Saída da mesa' },
    { id: 'VN', kind: 'voltage', plus: 'U1.inn', minus: 'GND', label: 'Entrada inversora' },
  ],
  goals: [
    {
      id: 'canais',
      description: 'Suba a bateria e a voz e ouça os três sons juntos.',
      check: { readout: 'LS1.averagePower', op: '>', value: 0.03 },
      solution: { 'V2.amplitude': 0.5, 'V3.amplitude': 0.5 },
      at: 0.05,
    },
  ],
});
