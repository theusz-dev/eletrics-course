import { defineCircuit, type ElementDoc, type Vec2 } from '../../engine';

/**
 * 19.3: forward/reverse starter of a 1 CV motor. K1 connects L1, L2, L3 to
 * U, V, W; K2 swaps L1 and L3. The electrical interlock is the 21-22 (NF) of
 * each contactor in series with the other's coil; two switches short those
 * contacts (the defect) to show the phase-to-phase short circuit.
 */
const wire = (id: string, ...points: Vec2[]): ElementDoc => ({ id, type: 'wire', points });

const source = (id: string, y: number, phase: number): ElementDoc => ({
  id,
  type: 'ac-voltage',
  a: [-2, y],
  b: [-13, y],
  label: `Fase ${id.replace('V', 'L')}`,
  params: { amplitude: 179.6, frequency: 60, phase },
});

const fuse = (id: string, x: number): ElementDoc => ({
  id,
  type: 'fuse',
  a: [x, 15],
  b: [x, 19],
  label: id,
  params: { rating: 10, kind: 'slow' },
});

const contact = (
  id: string,
  x: number,
  y: number,
  of: string,
  numbers: string,
  normallyClosed = false,
  label = of,
): ElementDoc => ({
  id,
  type: 'linked-contact',
  a: [x, y],
  b: [x, y + 5],
  label,
  params: { of, numbers, normallyClosed },
});

export default defineCircuit({
  id: 'm19/reversao',
  title: 'Reversão de motor trifásico com intertravamento',
  description:
    'À esquerda, a força: três fases de uma rede 127/220 V passam pelos fusíveis F1 a F3 e chegam a dois contatores. K1 liga L1, L2 e L3 aos terminais U, V e W; K2 troca L1 com L3. Depois deles vêm o relé térmico FT1 e um motor trifásico de 1 CV. À direita, o comando em 127 V: fusível F4, contato 95-96 do térmico, botão Desliga B0 e dois ramos, Avanço (B1 com o selo de K1) e Reverso (B2 com o selo de K2). Em cada ramo, o contato 21-22 do outro contator fica em série com a bobina: é o intertravamento elétrico. Duas chaves de defeito curto-circuitam esses contatos. Com o defeito, apertar o botão do outro sentido liga os dois contatores juntos, o que fecha um curto entre fases e rompe os fusíveis.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    source('V1', 0, 0),
    source('V2', 6, -120),
    source('V3', 12, 120),
    wire('WN', [-13, 0], [-13, 6], [-13, 12], [-13, 15]),
    { id: 'G', type: 'ground', at: [-13, 15] },
    wire('R1', [-2, 0], [6, 0], [6, 15]),
    wire('R2', [-2, 6], [11, 6], [11, 15]),
    wire('R3', [-2, 12], [16, 12], [16, 15]),

    fuse('F1', 6),
    fuse('F2', 11),
    fuse('F3', 16),

    // Each phase goes down to K1 and taps across to K2.
    wire('D1', [6, 19], [6, 20], [6, 24]),
    wire('D2', [11, 19], [11, 21], [11, 24]),
    wire('D3', [16, 19], [16, 22], [16, 24]),
    wire('T1', [6, 20], [22, 20], [22, 24]),
    wire('T2', [11, 21], [27, 21], [27, 24]),
    wire('T3', [16, 22], [32, 22], [32, 24]),

    contact('K1a', 6, 24, 'K1', '1-2'),
    contact('K1b', 11, 24, 'K1', '3-4'),
    contact('K1c', 16, 24, 'K1', '5-6'),
    contact('K2a', 22, 24, 'K2', '1-2'),
    contact('K2b', 27, 24, 'K2', '3-4'),
    contact('K2c', 32, 24, 'K2', '5-6'),

    wire('O1', [6, 29], [6, 31], [6, 34]),
    wire('O2', [11, 29], [11, 32], [11, 34]),
    wire('O3', [16, 29], [16, 33], [16, 34]),
    // K2 returns with L1 and L3 swapped: its L1 pole goes to the W side.
    wire('X1', [22, 29], [22, 33], [16, 33]),
    wire('X2', [27, 29], [27, 32], [11, 32]),
    wire('X3', [32, 29], [32, 31], [6, 31]),

    {
      id: 'FT1',
      type: 'thermal-overload',
      at: [11, 36],
      label: 'FT1',
      params: { setting: 3 },
    },
    wire('M_U', [6, 38], [6, 41], [9, 41], [9, 43]),
    wire('M_V', [11, 38], [11, 43]),
    wire('M_W', [16, 38], [16, 41], [13, 41], [13, 43]),
    {
      id: 'M1',
      type: 'ac-motor-3ph',
      at: [11, 46],
      label: 'Motor 1 CV',
      params: { power: 750, voltage: 220, connection: 'triangulo', inertia: 0.04, load: 3 },
    },

    // Control circuit: L1 to neutral, 127 V.
    wire('WCT', [6, 0], [42, 0]),
    {
      id: 'F4',
      type: 'fuse',
      a: [42, 0],
      b: [42, 5],
      label: 'F4',
      params: { rating: 2, kind: 'slow' },
    },
    contact('FT1NF', 42, 5, 'FT1', '95-96', true),
    {
      id: 'B0',
      type: 'push-button',
      a: [42, 10],
      b: [42, 15],
      label: 'B0 Desliga',
      params: { normallyClosed: true },
      control: { param: 'pressed', label: 'B0 Desliga', kind: 'momentary' },
    },
    wire('WBUS', [42, 15], [42, 17], [53, 17], [64, 17], [75, 17]),

    // Forward branch.
    {
      id: 'B1',
      type: 'push-button',
      a: [42, 17],
      b: [42, 22],
      label: 'B1 Avanço',
      control: { param: 'pressed', label: 'B1 Avanço', kind: 'momentary' },
    },
    contact('K1S', 53, 17, 'K1', '13-14'),
    wire('WJ1', [53, 22], [53, 24], [42, 24]),
    wire('WB1', [42, 22], [42, 24], [42, 25], [42, 26]),
    contact('K2NF', 42, 26, 'K2', '21-22', true),
    wire('WX1a', [42, 25], [35, 25], [35, 26]),
    {
      id: 'X21',
      type: 'switch',
      a: [35, 26],
      b: [35, 31],
      label: 'X1',
      params: { closed: false },
      control: { param: 'closed', label: 'Defeito: 21-22 de K2 em curto', kind: 'toggle' },
    },
    wire('WX1b', [35, 31], [35, 32], [42, 32]),
    wire('WC1', [42, 31], [42, 32], [42, 34]),
    {
      id: 'K1',
      type: 'contactor-coil',
      a: [42, 34],
      b: [42, 41],
      label: 'K1',
      params: { coilVoltage: 127, holdPower: 8 },
    },

    // Reverse branch.
    {
      id: 'B2',
      type: 'push-button',
      a: [64, 17],
      b: [64, 22],
      label: 'B2 Reverso',
      control: { param: 'pressed', label: 'B2 Reverso', kind: 'momentary' },
    },
    contact('K2S', 75, 17, 'K2', '13-14'),
    wire('WJ2', [75, 22], [75, 24], [64, 24]),
    wire('WB2', [64, 22], [64, 24], [64, 25], [64, 26]),
    contact('K1NF', 64, 26, 'K1', '21-22', true),
    wire('WX2a', [64, 25], [57, 25], [57, 26]),
    {
      id: 'X22',
      type: 'switch',
      a: [57, 26],
      b: [57, 31],
      label: 'X2',
      params: { closed: false },
      control: { param: 'closed', label: 'Defeito: 21-22 de K1 em curto', kind: 'toggle' },
    },
    wire('WX2b', [57, 31], [57, 32], [64, 32]),
    wire('WC2', [64, 31], [64, 32], [64, 34]),
    {
      id: 'K2',
      type: 'contactor-coil',
      a: [64, 34],
      b: [64, 41],
      label: 'K2',
      params: { coilVoltage: 127, holdPower: 8 },
    },

    // Neutral back to the sources.
    wire('WNC', [64, 41], [64, 50], [42, 50], [-13, 50], [-13, 15]),
    wire('WNC1', [42, 41], [42, 50]),
  ],
  probes: [
    { id: 'IF1', kind: 'current', element: 'F1', label: 'Corrente na fase L1' },
    { id: 'IF3', kind: 'current', element: 'F3', label: 'Corrente na fase L3' },
  ],
  goals: [
    {
      id: 'parado',
      description: 'Ao abrir a simulação, os dois contatores estão desatracados.',
      check: { readout: 'K1.closed', op: '==', value: false },
      at: 0.5,
    },
  ],
});
