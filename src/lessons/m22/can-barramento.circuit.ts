import { defineCircuit } from '../../engine';

/**
 * 22.7: two modules on a CAN bus at 500 kbit/s. The student sees CANH and CANL
 * and breaks the bus: short, open wire, wrong termination.
 */
export default defineCircuit({
  id: 'm22/can-barramento',
  title: 'Barramento CAN funcionando e com defeito',
  description:
    'O módulo da esquerda transmite bits e o da direita escuta, ligados por dois fios, CANH e CANL, com um terminador de 120 Ω em cada ponta. Os canais do osciloscópio mostram as duas linhas no módulo da direita. Você pode romper o fio CANH, pôr os fios em curto, ligar o CANL à massa e mudar o terminador da direita.',
  analysis: { kind: 'transient', dt: 5e-8, speed: 0.001, tStop: 0.01 },
  elements: [
    {
      id: 'N1',
      type: 'can-node',
      at: [0, 2],
      label: 'Transmite',
      params: { sending: true },
    },
    {
      id: 'RT1',
      type: 'resistor',
      a: [6, 0],
      b: [6, 4],
      label: '120 Ω',
      params: { resistance: 120 },
    },
    {
      id: 'H1',
      type: 'wire',
      points: [
        [3, 0],
        [6, 0],
        [10, 0],
      ],
    },
    {
      id: 'SA',
      type: 'switch',
      a: [10, 0],
      b: [16, 0],
      label: 'Fio CANH',
      params: { closed: true },
      control: { param: 'closed', label: 'Fio CANH inteiro', kind: 'toggle' },
    },
    {
      id: 'H2',
      type: 'wire',
      points: [
        [16, 0],
        [18, 0],
        [28, 0],
        [34, 0],
        [37, 0],
      ],
    },
    {
      id: 'L1',
      type: 'wire',
      points: [
        [3, 4],
        [6, 4],
        [18, 4],
        [22, 4],
        [28, 4],
        [34, 4],
        [37, 4],
      ],
    },
    {
      id: 'SC',
      type: 'switch',
      a: [18, 0],
      b: [18, 4],
      label: 'Curto',
      control: { param: 'closed', label: 'CANH em curto com CANL', kind: 'toggle' },
    },
    {
      id: 'SG',
      type: 'switch',
      a: [22, 4],
      b: [22, 10],
      label: 'Massa',
      control: { param: 'closed', label: 'CANL em curto com a massa', kind: 'toggle' },
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [28, 0],
      b: [28, 4],
      label: 'fios',
      params: { capacitance: 1e-9 },
    },
    {
      id: 'RT2',
      type: 'resistor',
      a: [34, 0],
      b: [34, 4],
      label: 'Terminador',
      params: { resistance: 120 },
      control: {
        param: 'resistance',
        label: 'Terminador da direita',
        kind: 'select',
        options: [
          { value: 120, label: '120 Ω (correto)' },
          { value: 1e9, label: 'Sem terminador' },
          { value: 40, label: 'Valor errado: 40 Ω' },
        ],
      },
    },
    { id: 'N2', type: 'can-node', at: [40, 2], flip: true, label: 'Escuta' },
    {
      id: 'WG',
      type: 'wire',
      points: [
        [0, 6],
        [0, 10],
        [22, 10],
        [40, 10],
        [40, 6],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 10] },
  ],
  probes: [
    { id: 'VH', kind: 'voltage', plus: 'N2.canh', minus: 'N2.gnd', label: 'CANH' },
    { id: 'VL', kind: 'voltage', plus: 'N2.canl', minus: 'N2.gnd', label: 'CANL' },
    { id: 'VD', kind: 'voltage', plus: 'N2.canh', minus: 'N2.canl', label: 'CANH − CANL' },
  ],
  goals: [
    {
      id: 'dominante-h',
      description: 'No bit dominante, o CANH sobe a cerca de 3,5 V.',
      check: { readout: 'VH', op: 'between', value: [3.4, 3.6] },
      at: 1.5e-6,
    },
    {
      id: 'dominante-l',
      description: 'No bit dominante, o CANL desce a cerca de 1,5 V.',
      check: { readout: 'VL', op: 'between', value: [1.4, 1.6] },
      at: 1.5e-6,
    },
    {
      id: 'recessivo',
      description: 'No bit recessivo, a diferença volta a zero.',
      check: { readout: 'VD', op: 'between', value: [-0.1, 0.1] },
      at: 3.5e-6,
    },
    {
      id: 'sem-terminador',
      description: 'Sem um terminador, a diferença no bit dominante sobe para cerca de 2,5 V.',
      check: { readout: 'VD', op: 'between', value: [2.35, 2.65] },
      solution: { 'RT2.resistance': 1e9 },
      at: 1.5e-6,
    },
    {
      id: 'curto',
      description: 'Com curto entre os fios, não há diferença.',
      check: { readout: 'VD', op: 'between', value: [-0.1, 0.1] },
      solution: { 'SC.closed': true },
      at: 1.5e-6,
    },
    {
      id: 'massa',
      description: 'Com o CANL na massa, ele fica preso em zero.',
      check: { readout: 'VL', op: 'between', value: [-0.1, 0.1] },
      solution: { 'SG.closed': true },
      at: 1.5e-6,
    },
    {
      id: 'aberto',
      description: 'Com o CANH rompido, o módulo que escuta deixa de ver o bit dominante.',
      check: { readout: 'VD', op: '<', value: 0.5 },
      solution: { 'SA.closed': false },
      at: 1.5e-6,
    },
  ],
});
