import { defineCircuit } from '../../engine';

/**
 * 23.7: the output stage of a small power amplifier on ±12 V, driving an 8 Ω
 * loudspeaker the student can listen to. S1 shorts the two bias diodes and
 * turns class AB into class B, with the crossover gap. The values the lesson
 * quotes are checked in ./estagio-de-saida.test.ts.
 */
export default defineCircuit({
  id: 'm23/estagio-de-saida',
  title: 'Estágio de saída com alto-falante',
  description:
    'Um transistor NPN em cima e um PNP embaixo, com os emissores ligados por dois resistores de 0,47 Ω à saída, que alimenta um alto-falante de 8 Ω. A fonte é simétrica, de +12 V e −12 V. Dois resistores de 330 Ω com dois diodos no meio polarizam as bases, e o sinal entra na base do NPN por um capacitor. A chave S1 põe os diodos em curto: fechada, o estágio é classe B e a saída fica parada enquanto a entrada está perto de zero; aberta, os dois transistores conduzem um pouco em repouso, classe AB, e a saída acompanha a entrada.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    {
      id: 'V1',
      type: 'audio-source',
      a: [0, 15],
      b: [0, 30],
      label: 'Sinal',
      params: { signal: 'tom', amplitude: 2, frequency: 440 },
      control: [
        {
          param: 'signal',
          label: 'Som',
          kind: 'select',
          options: [
            { value: 'tom', label: 'Tom puro' },
            { value: 'melodia', label: 'Melodia' },
            { value: 'voz', label: 'Voz (a, e, i, o, u)' },
            { value: 'bateria', label: 'Bateria' },
          ],
        },
        {
          param: 'amplitude',
          label: 'Amplitude do sinal (pico)',
          kind: 'slider',
          min: 0.5,
          max: 9,
          step: 0.1,
          unit: 'V',
        },
        {
          param: 'frequency',
          label: 'Frequência do tom',
          kind: 'slider',
          min: 100,
          max: 4000,
          log: true,
          unit: 'Hz',
        },
      ],
    },
    {
      id: 'W0',
      type: 'wire',
      points: [
        [0, 15],
        [0, 8],
      ],
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [0, 8],
      b: [6, 8],
      label: 'C1',
      params: { capacitance: 220e-6 },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [12, 0],
      b: [12, 8],
      label: 'R1',
      params: { resistance: 330, watts: 1 },
    },
    { id: 'D1', type: 'diode', a: [12, 8], b: [12, 15], label: 'D1', params: { model: 'signal' } },
    { id: 'D2', type: 'diode', a: [12, 15], b: [12, 22], label: 'D2', params: { model: 'signal' } },
    {
      id: 'R2',
      type: 'resistor',
      a: [12, 22],
      b: [12, 30],
      label: 'R2',
      params: { resistance: 330, watts: 1 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [12, 8],
        [6, 8],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [6, 8],
      b: [6, 22],
      label: 'S1',
      params: { closed: true },
      control: { param: 'closed', label: 'Diodos em curto (classe B)', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [6, 22],
        [12, 22],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [12, 8],
        [20, 8],
      ],
    },
    {
      id: 'Q1',
      type: 'npn',
      at: [22, 8],
      label: 'Q1',
      params: { beta: 100, is: 1e-13, vceo: 60, power: 25 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [12, 22],
        [20, 22],
      ],
    },
    {
      id: 'Q2',
      type: 'pnp',
      at: [22, 22],
      rot: 180,
      flip: true,
      label: 'Q2',
      params: { beta: 100, is: 1e-13, vceo: 60, power: 25 },
    },
    {
      id: 'R3',
      type: 'resistor',
      a: [23, 10],
      b: [23, 15],
      label: 'R3',
      params: { resistance: 0.47, watts: 2 },
    },
    {
      id: 'R4',
      type: 'resistor',
      a: [23, 15],
      b: [23, 20],
      label: 'R4',
      params: { resistance: 0.47, watts: 2 },
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [23, 15],
        [31, 15],
      ],
    },
    {
      id: 'LS1',
      type: 'loudspeaker',
      a: [31, 15],
      b: [31, 30],
      label: 'Alto-falante',
      params: { impedance: 8, power: 10 },
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [12, 0],
        [23, 0],
        [23, 6],
      ],
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [23, 0],
        [42, 0],
      ],
    },
    {
      id: 'V2',
      type: 'dc-voltage',
      a: [42, 0],
      b: [42, 15],
      label: '+12 V',
      params: { voltage: 12 },
    },
    {
      id: 'V3',
      type: 'dc-voltage',
      a: [42, 15],
      b: [42, 36],
      label: '−12 V',
      params: { voltage: 12 },
    },
    {
      id: 'W9',
      type: 'wire',
      points: [
        [12, 30],
        [12, 36],
        [23, 36],
        [42, 36],
      ],
    },
    {
      id: 'W10',
      type: 'wire',
      points: [
        [23, 24],
        [23, 36],
      ],
    },
    {
      id: 'W11',
      type: 'wire',
      points: [
        [42, 15],
        [38, 15],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 30] },
    { id: 'G2', type: 'ground', at: [31, 30] },
    { id: 'G3', type: 'ground', at: [38, 15] },
  ],
  probes: [
    { id: 'VIN', kind: 'voltage', plus: 'V1.a', minus: 'GND', label: 'Entrada' },
    { id: 'VOUT', kind: 'voltage', plus: 'LS1.a', minus: 'GND', label: 'Saída' },
  ],
  goals: [
    {
      id: 'classe-ab',
      description:
        'Abra S1: os dois transistores passam a conduzir um pouco em repouso e o degrau no zero some.',
      check: { readout: 'D1.current', op: '>', value: 1e-3 },
      solution: { 'S1.closed': false },
      at: 0.2,
    },
  ],
});
