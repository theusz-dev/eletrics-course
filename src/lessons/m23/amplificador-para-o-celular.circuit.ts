import { defineCircuit } from '../../engine';
import { SOM } from './comum';

/** 23.9: the workshop build. Phone output, volume pot, coupling capacitor, amplifier module, loudspeaker. */
export default defineCircuit({
  id: 'm23/amplificador-para-o-celular',
  title: 'Amplificador para o celular',
  description:
    'A saída de fone de um celular (fonte de áudio) alimenta um potenciômetro de 10 kΩ usado como volume. O cursor do potenciômetro passa por um capacitor de 1 µF até a entrada de um módulo amplificador integrado com ganho 20, alimentado com 9 V, que aciona um alto-falante de 8 Ω.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    {
      id: 'V1',
      type: 'audio-source',
      a: [0, 10],
      b: [0, 18],
      label: 'Celular',
      params: { signal: 'melodia', amplitude: 0.4 },
      control: [
        SOM,
        {
          param: 'amplitude',
          label: 'Volume do celular (pico)',
          kind: 'slider',
          min: 0.05,
          max: 0.5,
          step: 0.05,
          unit: 'V',
        },
      ],
    },
    { id: 'G99', type: 'ground', at: [0, 18] },
    {
      id: 'W100',
      type: 'wire',
      points: [
        [0, 10],
        [0, 4],
        [14, 4],
        [14, 10],
      ],
    },
    {
      id: 'P1',
      type: 'potentiometer',
      at: [10, 10],
      label: 'Volume',
      params: { resistance: 10000, position: 0.3 },
      control: {
        param: 'position',
        label: 'Potenciômetro de volume',
        kind: 'slider',
        min: 0,
        max: 1,
        step: 0.01,
      },
    },
    { id: 'G101', type: 'ground', at: [6, 10] },
    {
      id: 'C1',
      type: 'capacitor',
      a: [10, 7],
      b: [18, 7],
      label: 'C1',
      params: { capacitance: 1e-6 },
    },
    { id: 'AP1', type: 'power-amp', at: [21, 7], label: 'Módulo', params: { gain: 20, vcc: 9 } },
    { id: 'G102', type: 'ground', at: [21, 10] },
    {
      id: 'W103',
      type: 'wire',
      points: [
        [24, 7],
        [28, 7],
      ],
    },
    {
      id: 'LS1',
      type: 'loudspeaker',
      a: [28, 7],
      b: [28, 15],
      label: 'Alto-falante',
      params: { impedance: 8, power: 3 },
    },
    { id: 'G104', type: 'ground', at: [28, 15] },
  ],
  probes: [
    { id: 'VIN', kind: 'voltage', plus: 'AP1.in', minus: 'GND', label: 'Entrada do módulo' },
    { id: 'VOUT', kind: 'voltage', plus: 'AP1.out', minus: 'GND', label: 'Saída' },
  ],
});
