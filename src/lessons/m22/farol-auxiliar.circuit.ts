import { defineCircuit } from '../../engine';

/**
 * 22.4: wiring an auxiliary headlight with fuse and relay, then testing the
 * protection. The long supply wire is a resistor with a power rating, so a
 * fuse that is too large lets a resistive short overheat it.
 */
export default defineCircuit({
  id: 'm22/farol-auxiliar',
  title: 'Farol auxiliar: fusível, fio e relé',
  description:
    'Uma bateria de 12 V alimenta, por um fusível perto do borne positivo, a chave do painel e um fio de 3 metros até o relé, perto do farol auxiliar de 55 W. A chave liga só a bobina do relé. A carroceria é a volta. Você escolhe o fusível e a seção do fio e simula um fio descascado encostando na carroceria depois do relé.',
  analysis: { kind: 'transient', dt: 1e-3, speed: 1 },
  elements: [
    {
      id: 'B1',
      type: 'battery',
      a: [0, 0],
      b: [0, 20],
      label: 'Bateria 12 V',
      params: { voltage: 12.6, resistance: 0.01 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [4, 0],
      ],
    },
    {
      id: 'F1',
      type: 'fuse',
      a: [4, 0],
      b: [10, 0],
      label: 'Fusível',
      params: { rating: 10 },
      control: {
        param: 'rating',
        label: 'Fusível perto da bateria',
        kind: 'select',
        options: [
          { value: 5, label: '5 A' },
          { value: 10, label: '10 A' },
          { value: 15, label: '15 A' },
          { value: 30, label: '30 A' },
        ],
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [10, 0],
        [16, 0],
        [18, 0],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [16, 0],
      b: [16, 6],
      label: 'Chave do painel',
      control: { param: 'closed', label: 'Chave do farol auxiliar', kind: 'toggle' },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [16, 6],
        [28, 6],
        [28, 8],
      ],
    },
    {
      id: 'FIO',
      type: 'resistor',
      a: [18, 0],
      b: [24, 0],
      label: 'Fio de 3 m',
      params: { resistance: 0.021, watts: 8 },
      control: {
        param: 'resistance',
        label: 'Seção do fio de 3 m',
        kind: 'select',
        options: [
          { value: 0.021, label: '2,5 mm² (21 mΩ)' },
          { value: 0.103, label: '0,5 mm² (103 mΩ)' },
        ],
      },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [24, 0],
        [24, 8],
      ],
    },
    {
      id: 'K1',
      type: 'relay-spdt',
      at: [26, 10],
      rot: 180,
      label: 'Relé',
      params: { coilVoltage: 12, coilResistance: 80, coilInductance: 0.05, contactRating: 30 },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [28, 12],
        [28, 20],
      ],
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [23, 12],
        [23, 14],
        [18, 14],
        [12, 14],
      ],
    },
    {
      id: 'E1',
      type: 'lamp',
      a: [18, 14],
      b: [18, 20],
      label: 'Farol auxiliar 55 W',
      params: { voltage: 12, power: 55 },
    },
    {
      id: 'RC',
      type: 'resistor',
      a: [12, 14],
      b: [12, 20],
      label: 'Fio descascado',
      params: { resistance: 1e7, watts: 5000 },
      control: {
        param: 'resistance',
        label: 'Fio descascado na carroceria',
        kind: 'select',
        options: [
          { value: 1e7, label: 'Não encosta' },
          { value: 0.3, label: 'Encosta mal (0,3 Ω)' },
          { value: 0.01, label: 'Encosta firme (curto franco)' },
        ],
      },
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [0, 20],
        [12, 20],
        [18, 20],
        [28, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 20] },
  ],
  probes: [
    { id: 'IF', kind: 'current', element: 'F1', label: 'Corrente no fusível' },
    { id: 'IS', kind: 'current', element: 'S1', label: 'Corrente na chave do painel' },
    { id: 'QF', kind: 'voltage', plus: 'FIO.a', minus: 'FIO.b', label: 'Queda no fio de 3 m' },
    { id: 'VL', kind: 'voltage', plus: 'E1.a', minus: 'E1.b', label: 'Tensão no farol' },
  ],
  goals: [
    {
      id: 'acender',
      description: 'Ligue a chave: o farol acende, com uns 4,7 A no fusível.',
      check: { readout: 'IF', op: 'between', value: [4.4, 5] },
      solution: { 'S1.closed': true },
      at: 1,
    },
    {
      id: 'curto-franco',
      description: 'Com o curto franco, o fusível de 10 A rompe.',
      check: { readout: 'F1.blown', op: '==', value: true },
      solution: { 'S1.closed': true, 'RC.resistance': 0.01 },
      at: 1,
    },
    {
      id: 'curto-fino',
      description: 'Fio de 0,5 mm², curto mal encostado e fusível de 10 A: o fusível rompe.',
      check: { readout: 'F1.blown', op: '==', value: true },
      solution: { 'S1.closed': true, 'RC.resistance': 0.3, 'FIO.resistance': 0.103 },
      at: 2,
    },
    {
      id: 'fio-queima',
      description:
        'Fusível de 30 A num fio de 0,5 mm²: no curto mal encostado, o fio queima antes do fusível.',
      check: { readout: 'FIO.burned', op: '==', value: true },
      solution: {
        'S1.closed': true,
        'RC.resistance': 0.3,
        'FIO.resistance': 0.103,
        'F1.rating': 30,
      },
      at: 40,
    },
  ],
});
