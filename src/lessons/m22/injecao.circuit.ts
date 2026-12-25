import { defineCircuit } from '../../engine';

/** 22.6: a fuel injector switched by the engine computer. */
export default defineCircuit({
  id: 'm22/injecao',
  title: 'Bico injetor e largura de pulso',
  description:
    'A bateria alimenta o bico injetor, e a saída da central o liga à massa durante o tempo de injeção. Os canais mostram a tensão no fio de comando e a corrente do bico. Você muda a rotação, o tempo de pulso e coloca defeitos.',
  analysis: { kind: 'transient', dt: 1e-5, speed: 0.05 },
  elements: [
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 14],
      label: 'Bateria',
      params: { voltage: 14 },
    },
    {
      id: 'INJ',
      type: 'fuel-injector',
      a: [0, 0],
      b: [12, 0],
      label: 'Bico',
      control: {
        param: 'fault',
        label: 'Defeito do bico',
        kind: 'select',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'entupido', label: 'Parcialmente entupido' },
          { value: 'travado', label: 'Agulha travada' },
          { value: 'aberto', label: 'Bobina interrompida' },
        ],
      },
    },
    {
      id: 'ECU',
      type: 'ecu-driver',
      at: [12, 7],
      label: 'Central',
      params: { rpm: 850, pulse: 3, clamp: 60 },
      control: [
        {
          param: 'rpm',
          label: 'Rotação do motor',
          kind: 'slider',
          min: 500,
          max: 6000,
          step: 50,
          unit: 'rpm',
        },
        {
          param: 'pulse',
          label: 'Largura do pulso',
          kind: 'slider',
          min: 1,
          max: 18,
          step: 0.5,
          unit: 'ms',
        },
        {
          param: 'fault',
          label: 'Comando da central',
          kind: 'select',
          options: [
            { value: 'nenhum', label: 'Normal' },
            { value: 'sem-comando', label: 'Sem comando' },
          ],
        },
      ],
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [12, 0],
        [12, 4],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [12, 10],
        [12, 14],
        [0, 14],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 14] },
  ],
  probes: [
    { id: 'VI', kind: 'voltage', plus: 'INJ.b', minus: 'GND', label: 'Fio de comando' },
    { id: 'II', kind: 'current', element: 'INJ', label: 'Corrente do bico' },
  ],
  goals: [
    {
      id: 'aberto',
      description: 'Com pulso de 3 ms, a agulha fica aberta cerca de 2,2 ms.',
      check: { readout: 'INJ.openTime', op: 'between', value: [2.1, 2.35] },
      at: 0.1,
    },
    {
      id: 'volume',
      description: 'Cada pulso entrega cerca de 6,6 mm³ de combustível.',
      check: { readout: 'INJ.volume', op: 'between', value: [6.4, 6.9] },
      at: 0.1,
    },
    {
      id: 'sem-comando',
      description: 'Sem comando, o bico não abre.',
      check: { readout: 'INJ.openTime', op: '==', value: 0 },
      solution: { 'ECU.fault': 'sem-comando' },
      at: 0.1,
    },
  ],
});
