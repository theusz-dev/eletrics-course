import { defineCircuit } from '../../engine';

/**
 * 27.7: how a touch screen feels a finger. The controller charges each
 * electrode through a resistor and times how long it takes to rise. Here:
 * 3 V pulses at 5 kHz through 1 MΩ into a 10 pF electrode (τ = 10 µs); a
 * finger adds about 10 pF (τ = 20 µs). 10 µs after each rising edge the
 * electrode is at 1,90 V alone and 1,18 V with the finger. The values are
 * scaled up to be easy to see; a real controller works with fractions of a
 * picofarad and much faster pulses.
 */
export default defineCircuit({
  id: 'm27/toque-capacitivo',
  title: 'O toque capacitivo',
  description:
    'Um gerador de pulsos de 3 V e 5 kHz carrega um eletrodo de 10 pF através de 1 MΩ. Sem o dedo, a constante de tempo é de 10 µs e o eletrodo chega a 1,90 V 10 µs depois de cada subida. Com o dedo, que soma cerca de 10 pF, a subida fica duas vezes mais lenta e o eletrodo está em 1,18 V no mesmo instante. O controlador do toque mede essa diferença.',
  analysis: { kind: 'transient', dt: 5e-7, tStop: 0.004, speed: 0.0004 },
  elements: [
    {
      id: 'VP',
      type: 'square-voltage',
      a: [0, 0],
      b: [0, 16],
      label: 'Pulsos do controlador',
      params: { high: 3, low: 0, frequency: 5000, duty: 0.5 },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [0, 0],
      b: [12, 0],
      label: '1 MΩ',
      params: { resistance: 1e6, watts: 0.05 },
    },
    {
      id: 'W1',
      type: 'wire',
      label: 'Eletrodo',
      points: [
        [12, 0],
        [24, 0],
      ],
    },
    {
      id: 'CE',
      type: 'capacitor',
      a: [12, 0],
      b: [12, 16],
      label: 'Eletrodo 10 pF',
      params: { capacitance: 10e-12, voltage: 16 },
    },
    {
      id: 'SD',
      type: 'switch',
      a: [24, 0],
      b: [24, 7],
      label: 'Dedo na tela',
      params: { closed: false },
      control: { param: 'closed', label: 'Dedo na tela', kind: 'toggle' },
    },
    {
      id: 'CD',
      type: 'capacitor',
      a: [24, 7],
      b: [24, 16],
      label: 'Dedo 10 pF',
      params: { capacitance: 10e-12, voltage: 16 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [24, 16],
        [12, 16],
        [0, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [
    { id: 'VPULSO', kind: 'voltage', plus: 'VP.a', minus: 'GND', label: 'Pulsos' },
    { id: 'VE', kind: 'voltage', plus: 'CE.a', minus: 'GND', label: 'Eletrodo' },
  ],
  goals: [
    {
      id: 'sem-dedo',
      description: 'Sem o dedo, 10 µs depois da subida o eletrodo está perto de 1,90 V.',
      check: { readout: 'VE', op: 'between', value: [1.82, 1.97] },
      at: 0.00101,
    },
    {
      id: 'com-dedo',
      description: 'Com o dedo, no mesmo instante o eletrodo está perto de 1,18 V.',
      check: { readout: 'VE', op: 'between', value: [1.1, 1.26] },
      at: 0.00101,
      solution: { 'SD.closed': true },
    },
  ],
});
