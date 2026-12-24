import { defineCircuit } from '../../engine';

/**
 * 23.1: an audio source wired straight to a small loudspeaker, to hear and see
 * what frequency and amplitude do. Values are checked in ./som.test.ts.
 */
export default defineCircuit({
  id: 'm23/som-e-sinal',
  title: 'Do sinal ao som',
  description:
    'Uma fonte de áudio ligada direto a um alto-falante de 8 Ω. Você escolhe o som, a amplitude em volts e a frequência do tom, vê a onda no osciloscópio e ouve o alto-falante.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    {
      id: 'V1',
      type: 'audio-source',
      a: [0, 0],
      b: [0, 14],
      label: 'Sinal',
      params: { signal: 'tom', amplitude: 1, frequency: 440 },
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
          label: 'Amplitude (pico)',
          kind: 'slider',
          min: 0.1,
          max: 6,
          step: 0.1,
          unit: 'V',
        },
        {
          param: 'frequency',
          label: 'Frequência do tom',
          kind: 'slider',
          min: 50,
          max: 8000,
          log: true,
          unit: 'Hz',
        },
      ],
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [16, 0],
      ],
    },
    {
      id: 'LS1',
      type: 'loudspeaker',
      a: [16, 0],
      b: [16, 14],
      label: 'Alto-falante',
      params: { impedance: 8, power: 10 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [16, 14],
        [0, 14],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 14] },
  ],
  probes: [{ id: 'VS', kind: 'voltage', plus: 'LS1.a', minus: 'GND', label: 'Sinal' }],
  goals: [
    {
      id: 'mais-alto',
      description: 'Com o tom de 440 Hz, aumente a amplitude até passar de 85 dB a 1 m.',
      check: { readout: 'LS1.spl', op: '>=', value: 85 },
      solution: { 'V1.amplitude': 4 },
      at: 0.3,
    },
  ],
});
