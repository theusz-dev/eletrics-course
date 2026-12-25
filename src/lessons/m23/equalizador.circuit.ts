import { defineCircuit } from '../../engine';
import { SOM, monitor } from './comum';

/** 23.4: two band tone control, filters buffered and summed back with the direct signal. */
export default defineCircuit({
  id: 'm23/equalizador',
  title: 'Equalizador de graves e agudos',
  description:
    'O som de uma fonte se divide em três caminhos: um direto; um que passa por um filtro passa-baixa (10 kΩ e 47 nF, corte em 340 Hz), que separa os graves; e um que passa por um passa-alta (4,7 nF e 10 kΩ, corte em 3,4 kHz), que separa os agudos. Cada filtro é seguido de um operacional como seguidor. Um somador inversor junta os três, e os resistores dos graves e dos agudos regulam quanto de cada um entra. Um amplificador de potência com alto-falante permite ouvir.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    {
      id: 'V1',
      type: 'audio-source',
      a: [0, 14],
      b: [0, 24],
      label: 'Música',
      params: { signal: 'bateria', amplitude: 0.5 },
      control: [SOM],
    },
    { id: 'G29', type: 'ground', at: [0, 24] },
    {
      id: 'W30',
      type: 'wire',
      points: [
        [0, 14],
        [4, 14],
      ],
    },
    {
      id: 'W31',
      type: 'wire',
      points: [
        [4, 4],
        [4, 14],
      ],
    },
    {
      id: 'W32',
      type: 'wire',
      points: [
        [4, 14],
        [4, 26],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [4, 4],
      b: [12, 4],
      label: 'R1',
      params: { resistance: 10000 },
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [12, 4],
      b: [12, 10],
      label: 'C1',
      params: { capacitance: 4.7e-8 },
    },
    { id: 'G33', type: 'ground', at: [12, 10] },
    {
      id: 'W34',
      type: 'wire',
      points: [
        [12, 4],
        [12, 5],
        [15, 5],
      ],
    },
    { id: 'U1', type: 'opamp', at: [18, 4], label: 'Graves', params: { vcc: 12, vee: -12 } },
    {
      id: 'W35',
      type: 'wire',
      points: [
        [15, 3],
        [15, 0],
        [21, 0],
        [21, 4],
      ],
    },
    {
      id: 'RG',
      type: 'resistor',
      a: [21, 4],
      b: [30, 4],
      label: 'R graves',
      params: { resistance: 30000 },
      control: {
        param: 'resistance',
        label: 'Graves (menor resistência, mais grave)',
        kind: 'slider',
        min: 5000,
        max: 200000,
        log: true,
        unit: 'Ω',
      },
    },
    {
      id: 'R0',
      type: 'resistor',
      a: [4, 14],
      b: [30, 14],
      label: 'R direto',
      params: { resistance: 30000 },
    },
    {
      id: 'C2',
      type: 'capacitor',
      a: [4, 26],
      b: [12, 26],
      label: 'C2',
      params: { capacitance: 4.7e-9 },
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [12, 26],
      b: [12, 32],
      label: 'R2',
      params: { resistance: 10000 },
    },
    { id: 'G36', type: 'ground', at: [12, 32] },
    {
      id: 'W37',
      type: 'wire',
      points: [
        [12, 26],
        [12, 25],
        [15, 25],
      ],
    },
    { id: 'U2', type: 'opamp', at: [18, 24], label: 'Agudos', params: { vcc: 12, vee: -12 } },
    {
      id: 'W38',
      type: 'wire',
      points: [
        [15, 23],
        [15, 20],
        [21, 20],
        [21, 24],
      ],
    },
    {
      id: 'RA',
      type: 'resistor',
      a: [21, 24],
      b: [30, 24],
      label: 'R agudos',
      params: { resistance: 30000 },
      control: {
        param: 'resistance',
        label: 'Agudos (menor resistência, mais agudo)',
        kind: 'slider',
        min: 5000,
        max: 200000,
        log: true,
        unit: 'Ω',
      },
    },
    {
      id: 'W39',
      type: 'wire',
      points: [
        [30, 4],
        [30, 14],
      ],
    },
    {
      id: 'W40',
      type: 'wire',
      points: [
        [30, 14],
        [30, 24],
      ],
    },
    {
      id: 'W41',
      type: 'wire',
      points: [
        [30, 13],
        [30, 14],
      ],
    },
    {
      id: 'W42',
      type: 'wire',
      points: [
        [30, 13],
        [33, 13],
      ],
    },
    { id: 'U3', type: 'opamp', at: [36, 14], label: 'Somador', params: { vcc: 12, vee: -12 } },
    { id: 'G43', type: 'ground', at: [33, 15] },
    {
      id: 'RF',
      type: 'resistor',
      a: [33, 8],
      b: [39, 8],
      label: 'RF',
      params: { resistance: 30000 },
    },
    {
      id: 'W44',
      type: 'wire',
      points: [
        [33, 8],
        [33, 13],
      ],
    },
    {
      id: 'W45',
      type: 'wire',
      points: [
        [39, 8],
        [39, 14],
      ],
    },
    {
      id: 'W46',
      type: 'wire',
      points: [
        [39, 14],
        [43, 14],
      ],
    },
    ...monitor(43, 14, 6),
  ],
  probes: [
    { id: 'VIN', kind: 'voltage', plus: 'V1.a', minus: 'GND', label: 'Entrada' },
    { id: 'VOUT', kind: 'voltage', plus: 'U3.out', minus: 'GND', label: 'Saída' },
  ],
});
