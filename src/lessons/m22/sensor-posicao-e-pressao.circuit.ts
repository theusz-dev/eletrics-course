import { defineCircuit } from '../../engine';

/** 22.5: throttle position and manifold pressure sensors on the same 5 V supply. */
export default defineCircuit({
  id: 'm22/sensor-posicao-e-pressao',
  title: 'Sensores de posição da borboleta e de pressão (MAP)',
  description:
    'A central alimenta com 5 V o sensor de posição da borboleta, um potenciômetro, e o sensor de pressão do coletor. Cada um devolve um sinal de tensão. Você pisa no acelerador, muda a pressão do coletor e coloca defeitos.',
  analysis: { kind: 'transient', dt: 2e-3, speed: 1 },
  elements: [
    { id: 'V1', type: 'dc-voltage', a: [0, 0], b: [0, 16], label: '5 V', params: { voltage: 5 } },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [10, 0],
        [30, 0],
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
      id: 'W3',
      type: 'wire',
      points: [
        [30, 0],
        [30, 5],
      ],
    },
    {
      id: 'TPS',
      type: 'throttle-sensor',
      at: [10, 8],
      label: 'Borboleta',
      control: [
        {
          param: 'motion',
          label: 'Acelerador',
          kind: 'select',
          options: [
            { value: 'manual', label: 'Controle manual' },
            { value: 'pedal', label: 'Pisar e soltar sem parar' },
          ],
        },
        {
          param: 'position',
          label: 'Abertura (manual)',
          kind: 'slider',
          min: 0,
          max: 1,
          step: 0.01,
        },
        {
          param: 'fault',
          label: 'Defeito da borboleta',
          kind: 'select',
          options: [
            { value: 'nenhum', label: 'Nenhum' },
            { value: 'trilha-gasta', label: 'Trilha gasta' },
            { value: 'aberto', label: 'Fio de sinal interrompido' },
          ],
        },
      ],
    },
    {
      id: 'MAP',
      type: 'map-sensor',
      at: [30, 8],
      label: 'MAP',
      control: [
        {
          param: 'pressure',
          label: 'Pressão no coletor',
          kind: 'slider',
          min: 20,
          max: 105,
          step: 1,
          unit: 'kPa',
        },
        {
          param: 'fault',
          label: 'Defeito do MAP',
          kind: 'select',
          options: [
            { value: 'nenhum', label: 'Nenhum' },
            { value: 'mangueira', label: 'Tomada de vácuo solta' },
            { value: 'aberto', label: 'Fio de sinal interrompido' },
          ],
        },
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [14, 8],
        [20, 8],
      ],
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [34, 8],
        [40, 8],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [20, 8],
      b: [20, 16],
      label: 'Central',
      params: { resistance: 100000 },
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [40, 8],
      b: [40, 16],
      label: 'Central',
      params: { resistance: 100000 },
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [10, 11],
        [10, 16],
      ],
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [30, 11],
        [30, 16],
      ],
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [0, 16],
        [10, 16],
        [20, 16],
        [30, 16],
        [40, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [
    { id: 'VT', kind: 'voltage', plus: 'R1.a', minus: 'GND', label: 'Sinal da borboleta' },
    { id: 'VM', kind: 'voltage', plus: 'R2.a', minus: 'GND', label: 'Sinal do MAP' },
  ],
  goals: [
    {
      id: 'fechada',
      description: 'Borboleta fechada: perto de 0,5 V.',
      check: { readout: 'VT', op: 'between', value: [0.45, 0.55] },
      at: 0.1,
    },
    {
      id: 'aberta',
      description: 'Pedal no fundo: perto de 4,5 V.',
      check: { readout: 'VT', op: 'between', value: [4.4, 4.55] },
      solution: { 'TPS.position': 1 },
      at: 0.1,
    },
    {
      id: 'lenta',
      description: 'Em marcha lenta, a 35 kPa, o MAP dá perto de 1,2 V.',
      check: { readout: 'VM', op: 'between', value: [1.15, 1.3] },
      at: 0.1,
    },
    {
      id: 'mangueira',
      description: 'Com a tomada de vácuo solta, o MAP mostra pressão atmosférica: perto de 4,4 V.',
      check: { readout: 'VM', op: 'between', value: [4.3, 4.5] },
      solution: { 'MAP.fault': 'mangueira' },
      at: 0.1,
    },
  ],
});
