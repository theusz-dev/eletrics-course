import { defineCircuit } from '../../engine';

/** 22.5: Hall speed sensor, powered, with the computer's pull-up resistor. */
export default defineCircuit({
  id: 'm22/sensor-rotacao-hall',
  title: 'Sensor de rotação Hall no osciloscópio',
  description:
    'Um sensor Hall de três fios é alimentado com 5 V pela central. A saída liga o sinal à massa quando passa um dente, e um resistor de 1 kΩ na central puxa o sinal de volta a 5 V. Você muda a rotação e coloca defeitos.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.05 },
  elements: [
    { id: 'V1', type: 'dc-voltage', a: [0, 0], b: [0, 16], label: '5 V', params: { voltage: 5 } },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [10, 0],
        [18, 0],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [10, 0],
        [10, 5],
      ],
    },
    {
      id: 'HS',
      type: 'crank-sensor',
      at: [10, 8],
      label: 'Sensor Hall',
      params: { kind: 'hall' },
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
            { value: 'aberto', label: 'Fio de sinal interrompido' },
          ],
        },
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [18, 0],
      b: [18, 8],
      label: 'Central',
      params: { resistance: 1000 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [14, 8],
        [18, 8],
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [10, 11],
        [10, 16],
        [0, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [{ id: 'VS', kind: 'voltage', plus: 'R1.b', minus: 'GND', label: 'Sinal do sensor' }],
  goals: [
    {
      id: 'frequencia',
      description: 'A 850 rpm passam 850 dentes por segundo (contando os que faltam).',
      check: { readout: 'HS.frequency', op: 'between', value: [849, 851] },
      at: 0.1,
    },
  ],
});
