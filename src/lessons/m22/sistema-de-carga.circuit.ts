import { defineCircuit } from '../../engine';

/**
 * 22.3: the charging system in operation: alternator, dashboard lamp,
 * battery and the loads of the car, at any engine speed.
 */
export default defineCircuit({
  id: 'm22/sistema-de-carga',
  title: 'Sistema de carga do carro',
  description:
    'O alternador, com seu regulador, alimenta a bateria e os consumidores do carro: os faróis, o desembaçador traseiro e a ventoinha. A lâmpada de carga do painel fica entre o positivo da bateria e o terminal L do alternador. Você muda a rotação do motor, liga os consumidores e coloca defeitos no alternador.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'G1',
      type: 'alternator',
      at: [8, 8],
      label: 'Alternador',
      control: [
        {
          param: 'engineRpm',
          label: 'Rotação do motor (0 = desligado)',
          kind: 'slider',
          min: 0,
          max: 5000,
          step: 50,
          unit: 'rpm',
        },
        {
          param: 'fault',
          label: 'Defeito',
          kind: 'select',
          options: [
            { value: 'nenhum', label: 'Nenhum' },
            { value: 'correia', label: 'Correia patinando' },
            { value: 'sem-campo', label: 'Escovas gastas' },
            { value: 'campo-total', label: 'Regulador travado no máximo' },
            { value: 'diodo-aberto', label: 'Um diodo aberto' },
            { value: 'diodo-curto', label: 'Um diodo em curto' },
          ],
        },
      ],
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [8, 4],
        [8, 0],
        [20, 0],
      ],
    },
    {
      id: 'LP',
      type: 'lamp',
      a: [0, 0],
      b: [0, 7],
      label: 'Luz da bateria',
      params: { voltage: 12, power: 2 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [0, 0],
        [8, 0],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [0, 7],
        [4, 7],
      ],
    },
    {
      id: 'B1',
      type: 'car-battery',
      a: [20, 0],
      b: [20, 16],
      label: 'Bateria',
      params: { soc: 0.9 },
    },
    {
      id: 'S1',
      type: 'switch',
      a: [20, 0],
      b: [30, 0],
      label: 'Faróis',
      control: { param: 'closed', label: 'Faróis', kind: 'toggle' },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [30, 0],
      b: [30, 16],
      label: '120 W',
      params: { resistance: 1.6, watts: 200 },
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [20, 0],
        [40, 0],
      ],
    },
    {
      id: 'S2',
      type: 'switch',
      a: [40, 0],
      b: [50, 0],
      label: 'Desemb.',
      control: { param: 'closed', label: 'Desembaçador e ventoinha', kind: 'toggle' },
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [50, 0],
      b: [50, 16],
      label: '300 W',
      params: { resistance: 0.65, watts: 500 },
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [50, 16],
        [30, 16],
        [20, 16],
        [8, 16],
        [8, 12],
      ],
    },
    { id: 'G', type: 'ground', at: [20, 16] },
  ],
  probes: [
    { id: 'VB', kind: 'voltage', plus: 'B1.a', minus: 'B1.b', label: 'Tensão na bateria' },
    { id: 'IA', kind: 'current', element: 'W1', label: 'Corrente do alternador' },
    {
      id: 'IB',
      kind: 'current',
      element: 'B1',
      label: 'Corrente da bateria (negativa: carregando)',
    },
  ],
  goals: [
    {
      id: 'parado',
      description: 'Com o motor desligado, a luz da bateria fica acesa.',
      check: { readout: 'LP.brightness', op: '>', value: 0.8 },
      solution: { 'G1.engineRpm': 0 },
    },
    {
      id: 'carregando',
      description: 'Com o motor em marcha lenta, a tensão sobe para cerca de 14,1 V.',
      check: { readout: 'VB', op: 'between', value: [14, 14.25] },
      at: 5,
    },
    {
      id: 'apagada',
      description: 'Carregando, a luz da bateria se apaga.',
      check: { readout: 'LP.brightness', op: '<', value: 0.05 },
      at: 5,
    },
    {
      id: 'consumidores',
      description:
        'Com tudo ligado, o alternador entrega cerca de 34 A e a tensão continua perto de 14,1 V.',
      check: { readout: 'IA', op: 'between', value: [32, 37] },
      solution: { 'S1.closed': true, 'S2.closed': true },
      at: 5,
    },
    {
      id: 'sem-campo',
      description: 'Com as escovas gastas, a bateria passa a alimentar o carro sozinha.',
      check: { readout: 'IB', op: 'between', value: [25, 29] },
      solution: { 'S1.closed': true, 'S2.closed': true, 'G1.fault': 'sem-campo' },
      at: 5,
    },
    {
      id: 'sobrecarga',
      description: 'Com o regulador travado, a tensão passa de 16 V.',
      check: { readout: 'VB', op: '>', value: 16 },
      solution: { 'G1.fault': 'campo-total' },
      at: 5,
    },
    {
      id: 'correia',
      description: 'Com a correia patinando, a marcha lenta não carrega.',
      check: { readout: 'LP.brightness', op: '>', value: 0.8 },
      solution: { 'G1.fault': 'correia' },
      at: 5,
    },
  ],
});
