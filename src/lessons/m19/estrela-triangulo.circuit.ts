import { defineCircuit, type ElementDoc, type Vec2 } from '../../engine';

/**
 * 19.4: star-delta starter of a 1 CV motor with six terminals (windings of
 * 220 V) on a 220 V network. K1 feeds U1, V1, W1 through the overload relay
 * (in the winding branch, so it is set to In/√3); K3 joins W2, U2, V2 (star);
 * K2 takes them to the lines (delta). KT times the changeover.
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
): ElementDoc => ({
  id,
  type: 'linked-contact',
  a: [x, y],
  b: [x, y + 5],
  label: of,
  params: { of, numbers, normallyClosed },
});

export default defineCircuit({
  id: 'm19/estrela-triangulo',
  title: 'Partida estrela-triângulo com temporizador',
  description:
    'À esquerda, a força: três fases de uma rede 127/220 V passam pelos fusíveis F1 a F3 e pelo contator principal K1, seguem pelo relé térmico FT1 até os terminais U1, V1 e W1 de um motor trifásico de seis pontas. Os terminais W2, U2 e V2 vão para dois contatores: K3 une os três (ligação estrela) e K2 liga cada um a uma fase (ligação triângulo). À direita, o comando em 127 V: fusível F4, contato 95-96 do térmico, botão Desliga B0, botão Liga B1 com o selo de K1, a bobina de K1, o temporizador KT, a bobina de K3 alimentada pelo contato 15-16 de KT e pelo 21-22 de K2, e a bobina de K2 alimentada pelo contato 15-18 de KT e pelo 21-22 de K3. Um controle muda o tempo do temporizador e outro a carga no eixo.',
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
    wire('D1', [6, 19], [6, 21]),
    wire('D2', [11, 19], [11, 21]),
    wire('D3', [16, 19], [16, 21]),
    contact('K1a', 6, 21, 'K1', '1-2'),
    contact('K1b', 11, 21, 'K1', '3-4'),
    contact('K1c', 16, 21, 'K1', '5-6'),

    // After K1: down to the overload relay, and taps to the delta contactor.
    wire('E1', [6, 26], [6, 27], [6, 33]),
    wire('E2', [11, 26], [11, 28], [11, 33]),
    wire('E3', [16, 26], [16, 29], [16, 33]),
    wire('T1', [6, 27], [22, 27], [22, 39]),
    wire('T2', [11, 28], [27, 28], [27, 39]),
    wire('T3', [16, 29], [32, 29], [32, 39]),

    {
      id: 'FT1',
      type: 'thermal-overload',
      at: [11, 35],
      label: 'FT1',
      params: { setting: 1.75 },
    },
    wire('M_U', [6, 37], [6, 40], [9, 40], [9, 43]),
    wire('M_V', [11, 37], [11, 43]),
    wire('M_W', [16, 37], [16, 40], [13, 40], [13, 43]),
    {
      id: 'M1',
      type: 'ac-motor-3ph-6t',
      at: [11, 46],
      label: 'Motor 1 CV',
      params: { power: 750, voltage: 220, inertia: 0.04, load: 2 },
      control: {
        param: 'load',
        label: 'Carga no eixo',
        kind: 'slider',
        min: 0,
        max: 6,
        step: 0.5,
        unit: 'N·m',
      },
    },

    // Delta: W2 to L1, U2 to L2, V2 to L3.
    contact('K2a', 22, 39, 'K2', '1-2'),
    contact('K2b', 27, 39, 'K2', '3-4'),
    contact('K2c', 32, 39, 'K2', '5-6'),
    wire('Y1', [9, 49], [9, 52]),
    wire('Y2', [11, 49], [11, 53]),
    wire('Y3', [13, 49], [13, 54]),
    wire('DW', [9, 52], [22, 52], [22, 44]),
    wire('DU', [11, 53], [27, 53], [27, 44]),
    wire('DV', [13, 54], [32, 54], [32, 44]),

    // Star: K3 joins the three ends.
    wire('SW', [9, 52], [2, 52], [2, 56]),
    wire('SU', [11, 53], [-4, 53], [-4, 56]),
    wire('SV', [13, 54], [-10, 54], [-10, 56]),
    contact('K3a', -10, 56, 'K3', '1-2'),
    contact('K3b', -4, 56, 'K3', '3-4'),
    contact('K3c', 2, 56, 'K3', '5-6'),
    wire('SP', [-10, 61], [-10, 63], [-4, 63], [2, 63], [2, 61]),
    wire('SP2', [-4, 61], [-4, 63]),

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
    wire('WSA', [42, 15], [42, 17], [53, 17]),
    {
      id: 'B1',
      type: 'push-button',
      a: [42, 17],
      b: [42, 22],
      label: 'B1 Liga',
      control: { param: 'pressed', label: 'B1 Liga', kind: 'momentary' },
    },
    contact('K1S', 53, 17, 'K1', '13-14'),
    wire('WSC', [53, 22], [53, 23], [42, 23]),
    wire('WSD', [42, 22], [42, 23], [42, 25]),
    wire('WRUN', [42, 25], [53, 25], [62, 25], [73, 25]),

    wire('WK1', [42, 25], [42, 37]),
    {
      id: 'K1',
      type: 'contactor-coil',
      a: [42, 37],
      b: [42, 44],
      label: 'K1',
      params: { coilVoltage: 127, holdPower: 8 },
    },
    wire('WKT', [53, 25], [53, 37]),
    {
      id: 'KT',
      type: 'timer-relay',
      a: [53, 37],
      b: [53, 44],
      label: 'KT',
      params: { coilVoltage: 127, delay: 5 },
      control: {
        param: 'delay',
        label: 'Tempo do temporizador',
        kind: 'slider',
        min: 0,
        max: 10,
        step: 0.5,
        unit: 's',
      },
    },
    contact('KTNF', 62, 25, 'KT', '15-16', true),
    contact('K2NF', 62, 30, 'K2', '21-22', true),
    wire('WK3', [62, 35], [62, 37]),
    {
      id: 'K3',
      type: 'contactor-coil',
      a: [62, 37],
      b: [62, 44],
      label: 'K3',
      params: { coilVoltage: 127, holdPower: 8 },
    },
    contact('KTNA', 73, 25, 'KT', '15-18'),
    contact('K3NF', 73, 30, 'K3', '21-22', true),
    wire('WK2', [73, 35], [73, 37]),
    {
      id: 'K2',
      type: 'contactor-coil',
      a: [73, 37],
      b: [73, 44],
      label: 'K2',
      params: { coilVoltage: 127, holdPower: 8 },
    },

    wire('WNC', [73, 44], [73, 66], [62, 66], [53, 66], [42, 66], [-16, 66], [-16, 15], [-13, 15]),
    wire('WNC1', [42, 44], [42, 66]),
    wire('WNC2', [53, 44], [53, 66]),
    wire('WNC3', [62, 44], [62, 66]),
  ],
  probes: [{ id: 'IL', kind: 'current', element: 'F1', label: 'Corrente de linha (L1)' }],
  goals: [
    {
      id: 'parado',
      description: 'Ao abrir a simulação, o motor está parado.',
      check: { readout: 'K1.closed', op: '==', value: false },
      at: 0.5,
    },
  ],
});
