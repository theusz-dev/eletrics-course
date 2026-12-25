import { defineCircuit } from '../../engine';

/** 22.5: inductive crankshaft sensor on a 60-2 wheel, seen on the scope. */
export default defineCircuit({
  id: 'm22/sensor-rotacao-indutivo',
  title: 'Sensor de rotação indutivo no osciloscópio',
  description:
    'Um sensor indutivo de dois fios fica junto da roda dentada do virabrequim, com 60 posições de dente e 2 dentes faltando. O sinal entra na central por uma resistência alta. Você muda a rotação e coloca defeitos.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.05 },
  elements: [
    {
      id: 'CR',
      type: 'crank-sensor',
      at: [6, 6],
      label: 'Sensor indutivo',
      params: { kind: 'indutivo' },
      control: [
        {
          param: 'rpm',
          label: 'Rotação do motor',
          kind: 'slider',
          min: 0,
          max: 3000,
          step: 50,
          unit: 'rpm',
        },
        {
          param: 'fault',
          label: 'Defeito',
          kind: 'select',
          options: [
            { value: 'nenhum', label: 'Nenhum' },
            { value: 'entreferro', label: 'Sensor afastado da roda' },
            { value: 'dente', label: 'Dente quebrado' },
            { value: 'aberto', label: 'Fio interrompido' },
          ],
        },
      ],
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [10, 6],
        [18, 6],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [18, 6],
      b: [18, 12],
      label: 'Central',
      params: { resistance: 100000 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [18, 12],
        [6, 12],
        [6, 9],
      ],
    },
    { id: 'G', type: 'ground', at: [6, 12] },
  ],
  probes: [{ id: 'VS', kind: 'voltage', plus: 'R1.a', minus: 'GND', label: 'Sinal do sensor' }],
  goals: [
    {
      id: 'lenta',
      description: 'A 850 rpm, o pico é de cerca de 3,4 V.',
      check: { readout: 'CR.amplitude', op: 'between', value: [3.3, 3.5] },
      at: 0.1,
    },
    {
      id: 'rapida',
      description: 'A 3.000 rpm, o pico chega a 12 V.',
      check: { readout: 'CR.amplitude', op: 'between', value: [11.9, 12.1] },
      solution: { 'CR.rpm': 3000 },
      at: 0.1,
    },
  ],
});
