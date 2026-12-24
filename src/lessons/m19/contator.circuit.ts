import { defineCircuit } from '../../engine';

/**
 * 19.1: a contactor coil on 127 V, fed by a selector switch, with three of
 * its contacts shown working: main 1-2 and auxiliary 13-14 (NA) light a
 * lamp each, auxiliary 21-22 (NF) a third one.
 */
export default defineCircuit({
  id: 'm19/contator',
  title: 'Contator: a bobina move os contatos',
  description:
    'Uma fonte de 127 V alimenta, em paralelo, quatro ramos. No primeiro, a chave S1 liga a bobina A1-A2 do contator K1. No segundo, o contato principal 1-2 de K1 liga uma lâmpada de carga. No terceiro, o contato auxiliar 13-14, normalmente aberto, liga o sinaleiro verde. No quarto, o contato auxiliar 21-22, normalmente fechado, liga o sinaleiro vermelho. Com S1 aberta só o vermelho fica aceso. Ao fechar S1, a bobina atrai a armadura: o vermelho apaga e a lâmpada de carga e o verde acendem.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.005 },
  scene3d: { scene: 'contator', bindings: { energized: 'K1.closed' } },
  elements: [
    {
      id: 'V1',
      type: 'ac-voltage',
      a: [0, 4],
      b: [0, 14],
      label: 'Rede 127 V',
      params: { amplitude: 179.6, frequency: 60 },
    },
    {
      id: 'WF',
      type: 'wire',
      points: [
        [0, 4],
        [0, 0],
        [8, 0],
        [19, 0],
        [28, 0],
        [41, 0],
      ],
    },
    {
      id: 'WN',
      type: 'wire',
      points: [
        [0, 14],
        [0, 18],
        [8, 18],
        [19, 18],
        [28, 18],
        [41, 18],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 18] },
    {
      id: 'S1',
      type: 'switch',
      a: [8, 0],
      b: [8, 8],
      label: 'S1',
      params: { closed: false },
      control: { param: 'closed', label: 'S1 (liga a bobina)', kind: 'toggle' },
    },
    {
      id: 'K1',
      type: 'contactor-coil',
      a: [8, 8],
      b: [8, 18],
      label: 'K1',
      params: { coilVoltage: 127, holdPower: 8 },
    },
    {
      id: 'P1',
      type: 'linked-contact',
      a: [19, 0],
      b: [19, 8],
      label: 'K1',
      params: { of: 'K1', numbers: '1-2' },
    },
    {
      id: 'L1',
      type: 'lamp',
      a: [19, 8],
      b: [19, 18],
      label: 'Carga',
      params: { voltage: 127, power: 60 },
    },
    {
      id: 'NA',
      type: 'linked-contact',
      a: [28, 0],
      b: [28, 8],
      label: 'K1',
      params: { of: 'K1', numbers: '13-14' },
    },
    {
      id: 'H1',
      type: 'lamp',
      a: [28, 8],
      b: [28, 18],
      label: 'Verde',
      params: { voltage: 127, power: 3 },
    },
    {
      id: 'NF',
      type: 'linked-contact',
      a: [41, 0],
      b: [41, 8],
      label: 'K1',
      params: { of: 'K1', normallyClosed: true, numbers: '21-22' },
    },
    {
      id: 'H2',
      type: 'lamp',
      a: [41, 8],
      b: [41, 18],
      label: 'Vermelho',
      params: { voltage: 127, power: 3 },
    },
  ],
  probes: [{ id: 'IB', kind: 'current', element: 'K1', label: 'Corrente na bobina' }],
  goals: [
    {
      id: 'repouso',
      description: 'Em repouso, só o sinaleiro vermelho está aceso.',
      check: { readout: 'H2.brightness', op: '>', value: 0.5 },
      at: 1,
    },
    {
      id: 'atraido',
      description: 'Com S1 fechada, o contator atrai e o sinaleiro verde acende.',
      check: { readout: 'H1.brightness', op: '>', value: 0.5 },
      at: 1,
      solution: { 'S1.closed': true },
    },
    {
      id: 'bobina',
      description: 'A bobina puxa cerca de 63 mA.',
      check: { readout: 'K1.current', op: 'between', value: [0.06, 0.066] },
      at: 1,
      solution: { 'S1.closed': true },
    },
  ],
});
