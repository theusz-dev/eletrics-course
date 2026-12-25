import { defineCircuit } from '../../engine';

/**
 * 22.7: the resistance between pins 6 and 14 of the diagnostic connector, with
 * the car unpowered, and what each fault does to it.
 */
export default defineCircuit({
  id: 'm22/can-resistencia',
  title: 'Resistência do barramento CAN com o carro desligado',
  description:
    'Dois fios, CANH em cima e CANL embaixo, com um terminador de 120 Ω em cada ponta. Um ohmímetro está ligado no meio, como nos pinos 6 e 14 do conector de diagnóstico, e mostra a leitura. Chaves simulam um fio rompido, um curto entre os dois fios, a falta de um terminador e um terceiro terminador instalado por engano.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'RT1',
      type: 'resistor',
      a: [0, 0],
      b: [0, 8],
      label: 'Ponta A',
      params: { resistance: 120 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [12, 0],
      ],
    },
    { id: 'OH', type: 'ohmmeter', a: [12, 0], b: [12, 8], label: '6 e 14' },
    {
      id: 'SA',
      type: 'switch',
      a: [12, 0],
      b: [20, 0],
      label: 'Fio CANH',
      params: { closed: true },
      control: { param: 'closed', label: 'Fio CANH inteiro', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [20, 0],
        [28, 0],
        [34, 0],
        [42, 0],
      ],
    },
    {
      id: 'SC',
      type: 'switch',
      a: [20, 0],
      b: [20, 8],
      label: 'Curto',
      control: { param: 'closed', label: 'CANH em curto com CANL', kind: 'toggle' },
    },
    {
      id: 'SX',
      type: 'switch',
      a: [28, 0],
      b: [28, 4],
      label: '',
      control: { param: 'closed', label: 'Ligar um terceiro terminador', kind: 'toggle' },
    },
    {
      id: 'RX',
      type: 'resistor',
      a: [28, 4],
      b: [28, 8],
      label: 'Extra',
      params: { resistance: 120 },
    },
    {
      id: 'ST',
      type: 'switch',
      a: [42, 0],
      b: [42, 4],
      label: '',
      params: { closed: true },
      control: { param: 'closed', label: 'Terminador da ponta direita no lugar', kind: 'toggle' },
    },
    {
      id: 'RT2',
      type: 'resistor',
      a: [42, 4],
      b: [42, 8],
      label: 'Ponta B',
      params: { resistance: 120 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [0, 8],
        [12, 8],
        [20, 8],
        [28, 8],
        [42, 8],
      ],
    },
    { id: 'G', type: 'ground', at: [12, 8] },
  ],
  goals: [
    {
      id: 'bom',
      description: 'Barramento bom: 60 Ω.',
      check: { readout: 'OH.resistance', op: 'between', value: [59.5, 60.5] },
    },
    {
      id: 'rompido',
      description: 'Com o fio CANH rompido entre o conector e a ponta direita, 120 Ω.',
      check: { readout: 'OH.resistance', op: 'between', value: [119, 121] },
      solution: { 'SA.closed': false },
    },
    {
      id: 'sem-terminador',
      description: 'Sem o terminador de uma ponta, 120 Ω.',
      check: { readout: 'OH.resistance', op: 'between', value: [119, 121] },
      solution: { 'ST.closed': false },
    },
    {
      id: 'curto',
      description: 'Com curto entre os fios, quase zero.',
      check: { readout: 'OH.resistance', op: '<', value: 1 },
      solution: { 'SC.closed': true },
    },
    {
      id: 'terceiro',
      description: 'Com três terminadores, 40 Ω.',
      check: { readout: 'OH.resistance', op: 'between', value: [39.5, 40.5] },
      solution: { 'SX.closed': true },
    },
  ],
});
