import { defineCircuit, type ElementDoc } from '../../engine';

/**
 * 19.2: direct-on-line start of a 1 CV three-phase motor (220 V between
 * lines): power diagram on the left (fuses, K1 main contacts, overload relay,
 * motor) and control diagram on the right at 127 V (fuse, 95-96, B0 stop,
 * B1 start with the 13-14 seal, coil, green run lamp; 97-98 lights the yellow
 * fault lamp). The overload's thermal time runs 10 times faster than real.
 */
const source = (id: string, y: number, phase: number): ElementDoc => ({
  id,
  type: 'ac-voltage',
  a: [-2, y],
  b: [-10, y],
  label: `Fase ${id.replace('V', 'L')}`,
  params: { amplitude: 179.6, frequency: 60, phase },
});

const column = (x: number, fuse: string, contact: string, numbers: string): ElementDoc[] => [
  {
    id: fuse,
    type: 'fuse',
    a: [x, 15],
    b: [x, 19],
    label: fuse,
    params: { rating: 10, kind: 'slow' },
  },
  {
    id: `WC${x}`,
    type: 'wire',
    points: [
      [x, 19],
      [x, 21],
    ],
  },
  {
    id: contact,
    type: 'linked-contact',
    a: [x, 21],
    b: [x, 25],
    label: 'K1',
    params: { of: 'K1', numbers },
  },
  {
    id: `WT${x}`,
    type: 'wire',
    points: [
      [x, 25],
      [x, 28],
    ],
  },
];

export default defineCircuit({
  id: 'm19/partida-direta',
  title: 'Partida direta com selo e relé térmico',
  description:
    'À esquerda, o diagrama de força: três fases de uma rede 127/220 V passam pelos fusíveis F1 a F3, pelos três contatos principais do contator K1 e pelo relé térmico FT1 até um motor trifásico de 1 CV. À direita, o comando em 127 V, entre a fase L1 e o neutro: fusível F4, contato 95-96 do relé térmico, botão Desliga B0, normalmente fechado, botão Liga B1 em paralelo com o contato 13-14 de K1 (o selo), e a bobina de K1 com o sinaleiro verde em paralelo. Quando o relé térmico desarma, o 95-96 abre e solta o contator, e o 97-98 acende o sinaleiro amarelo de falha. Um controle muda a carga no eixo do motor, e uma chave abre a fase L3. O aquecimento do relé térmico está acelerado 10 vezes.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    source('V1', 0, 0),
    source('V2', 6, -120),
    source('V3', 12, 120),
    {
      id: 'WN',
      type: 'wire',
      points: [
        [-10, 0],
        [-10, 6],
        [-10, 12],
        [-10, 15],
      ],
    },
    { id: 'G', type: 'ground', at: [-10, 15] },

    // Phase rails.
    {
      id: 'R1',
      type: 'wire',
      points: [
        [-2, 0],
        [6, 0],
        [6, 15],
      ],
    },
    {
      id: 'R2',
      type: 'wire',
      points: [
        [-2, 6],
        [11, 6],
        [11, 15],
      ],
    },
    {
      id: 'S3',
      type: 'switch',
      a: [-2, 12],
      b: [3, 12],
      label: 'Fase L3',
      params: { closed: true },
      control: { param: 'closed', label: 'Fase L3 presente', kind: 'toggle' },
    },
    {
      id: 'R3',
      type: 'wire',
      points: [
        [3, 12],
        [16, 12],
        [16, 15],
      ],
    },

    ...column(6, 'F1', 'K1a', '1-2'),
    ...column(11, 'F2', 'K1b', '3-4'),
    ...column(16, 'F3', 'K1c', '5-6'),

    {
      id: 'FT1',
      type: 'thermal-overload',
      at: [11, 30],
      label: 'FT1',
      params: { setting: 3, timeScale: 10 },
      control: { param: 'reset', label: 'Rearme do térmico', kind: 'momentary' },
    },
    {
      id: 'M_U',
      type: 'wire',
      points: [
        [6, 32],
        [6, 35],
        [9, 35],
        [9, 37],
      ],
    },
    {
      id: 'M_V',
      type: 'wire',
      points: [
        [11, 32],
        [11, 37],
      ],
    },
    {
      id: 'M_W',
      type: 'wire',
      points: [
        [16, 32],
        [16, 35],
        [13, 35],
        [13, 37],
      ],
    },
    {
      id: 'M1',
      type: 'ac-motor-3ph',
      at: [11, 40],
      label: 'Motor 1 CV',
      params: { power: 750, voltage: 220, connection: 'triangulo', inertia: 0.04, load: 3 },
      control: {
        param: 'load',
        label: 'Carga no eixo',
        kind: 'slider',
        min: 0,
        max: 10,
        step: 0.5,
        unit: 'N·m',
      },
    },

    // Control circuit: L1 to neutral, 127 V.
    {
      id: 'WCT',
      type: 'wire',
      points: [
        [6, 0],
        [30, 0],
      ],
    },
    {
      id: 'F4',
      type: 'fuse',
      a: [30, 0],
      b: [30, 5],
      label: 'F4',
      params: { rating: 2, kind: 'slow' },
    },
    {
      id: 'FT1NF',
      type: 'linked-contact',
      a: [30, 5],
      b: [30, 10],
      label: 'FT1',
      params: { of: 'FT1', normallyClosed: true, numbers: '95-96' },
    },
    {
      id: 'B0',
      type: 'push-button',
      a: [30, 10],
      b: [30, 15],
      label: 'B0 Desliga',
      params: { normallyClosed: true },
      control: { param: 'pressed', label: 'B0 Desliga', kind: 'momentary' },
    },
    {
      id: 'WSA',
      type: 'wire',
      points: [
        [30, 15],
        [30, 16],
        [39, 16],
        [39, 17],
      ],
    },
    {
      id: 'WSB',
      type: 'wire',
      points: [
        [30, 16],
        [30, 17],
      ],
    },
    {
      id: 'B1',
      type: 'push-button',
      a: [30, 17],
      b: [30, 22],
      label: 'B1 Liga',
      control: { param: 'pressed', label: 'B1 Liga', kind: 'momentary' },
    },
    {
      id: 'K1S',
      type: 'linked-contact',
      a: [39, 17],
      b: [39, 22],
      label: 'K1',
      params: { of: 'K1', numbers: '13-14' },
    },
    {
      id: 'WSC',
      type: 'wire',
      points: [
        [39, 22],
        [39, 23],
        [30, 23],
      ],
    },
    {
      id: 'WSD',
      type: 'wire',
      points: [
        [30, 22],
        [30, 23],
      ],
    },
    {
      id: 'WK',
      type: 'wire',
      points: [
        [30, 23],
        [30, 24],
      ],
    },
    {
      id: 'K1',
      type: 'contactor-coil',
      a: [30, 24],
      b: [30, 30],
      label: 'K1',
      params: { coilVoltage: 127, holdPower: 8 },
    },
    {
      id: 'WH',
      type: 'wire',
      points: [
        [30, 23],
        [42, 23],
        [42, 24],
      ],
    },
    {
      id: 'H1',
      type: 'lamp',
      a: [42, 24],
      b: [42, 30],
      label: 'Ligado',
      params: { voltage: 127, power: 3 },
    },
    {
      id: 'WF5',
      type: 'wire',
      points: [
        [30, 5],
        [52, 5],
      ],
    },
    {
      id: 'FT1NA',
      type: 'linked-contact',
      a: [52, 5],
      b: [52, 10],
      label: 'FT1',
      params: { of: 'FT1', numbers: '97-98' },
    },
    {
      id: 'H2',
      type: 'lamp',
      a: [52, 10],
      b: [52, 30],
      label: 'Falha',
      params: { voltage: 127, power: 3 },
    },
    {
      id: 'WNC',
      type: 'wire',
      points: [
        [30, 30],
        [30, 33],
        [42, 33],
        [52, 33],
      ],
    },
    {
      id: 'WNH',
      type: 'wire',
      points: [
        [42, 30],
        [42, 33],
      ],
    },
    {
      id: 'WNF',
      type: 'wire',
      points: [
        [52, 30],
        [52, 33],
      ],
    },
    { id: 'G2', type: 'ground', at: [42, 33] },
  ],
  probes: [
    { id: 'I1', kind: 'current', element: 'F1', label: 'Corrente na fase L1' },
    { id: 'I3', kind: 'current', element: 'F3', label: 'Corrente na fase L3' },
  ],
});
