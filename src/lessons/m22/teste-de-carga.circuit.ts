import { defineCircuit } from '../../engine';

/** 22.2: the load test: half the CCA for 15 s, and the voltage must stay up. */
export default defineCircuit({
  id: 'm22/teste-de-carga',
  title: 'Teste de carga da bateria',
  description:
    'Um testador de carga, que é uma resistência grossa de 0,045 Ω, é ligado aos polos de uma bateria de 60 Ah com 450 A de CCA e puxa cerca de metade do CCA. Você escolhe o estado da bateria e a temperatura e lê a tensão nos polos enquanto a carga está ligada.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'B1',
      type: 'car-battery',
      a: [0, 0],
      b: [0, 14],
      label: 'Bateria 450 A CCA',
      control: [
        {
          param: 'health',
          label: 'Bateria testada',
          kind: 'select',
          options: [
            { value: 1, label: 'Bateria nova' },
            { value: 0.4, label: 'Bateria no fim da vida' },
          ],
        },
        {
          param: 'temperature',
          label: 'Temperatura da bateria',
          kind: 'slider',
          min: -10,
          max: 40,
          step: 1,
          unit: '°C',
        },
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [0, 0],
      b: [12, 0],
      label: 'Testador',
      control: { param: 'closed', label: 'Ligar o testador de carga', kind: 'toggle' },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [12, 0],
      b: [12, 14],
      label: 'Carga',
      params: { resistance: 0.045, watts: 20000 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [12, 14],
        [0, 14],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 14] },
  ],
  probes: [
    { id: 'VB', kind: 'voltage', plus: 'B1.a', minus: 'B1.b', label: 'Tensão nos polos' },
    { id: 'IC', kind: 'current', element: 'R1', label: 'Corrente do testador' },
  ],
  goals: [
    {
      id: 'boa',
      description: 'A bateria nova, a 25 °C, segura cerca de 10,5 V.',
      check: { readout: 'VB', op: 'between', value: [10.4, 10.65] },
      solution: { 'S1.closed': true },
      at: 15,
    },
    {
      id: 'corrente',
      description: 'O testador puxa cerca de 230 A, metade do CCA.',
      check: { readout: 'IC', op: 'between', value: [220, 245] },
      solution: { 'S1.closed': true },
      at: 15,
    },
    {
      id: 'ruim',
      description: 'A bateria no fim da vida cai para cerca de 8,4 V.',
      check: { readout: 'VB', op: 'between', value: [8.3, 8.55] },
      solution: { 'S1.closed': true, 'B1.health': 0.4 },
      at: 15,
    },
  ],
});
