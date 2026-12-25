import { defineCircuit } from '../../engine';

/** 22.5: the coolant temperature sensor as the computer reads it: a divider fed with 5 V. */
export default defineCircuit({
  id: 'm22/sensor-temperatura',
  title: 'Sensor de temperatura do motor',
  description:
    'Dentro da central, 5 V passam por um resistor de 10 kΩ e chegam ao fio do sensor de temperatura, um NTC ligado à massa. A tensão nesse fio é o que a central lê. Você muda a temperatura da água e provoca fio interrompido ou fio em curto com a massa.',
  analysis: { kind: 'dc' },
  elements: [
    { id: 'V1', type: 'dc-voltage', a: [0, 0], b: [0, 12], label: '5 V', params: { voltage: 5 } },
    {
      id: 'R1',
      type: 'resistor',
      a: [0, 0],
      b: [10, 0],
      label: 'Na central',
      params: { resistance: 10000 },
    },
    {
      id: 'RF',
      type: 'resistor',
      a: [10, 0],
      b: [20, 0],
      label: 'Fio',
      params: { resistance: 0.05 },
      control: {
        param: 'resistance',
        label: 'Fio do sensor',
        kind: 'select',
        options: [
          { value: 0.05, label: 'Inteiro' },
          { value: 1e8, label: 'Interrompido (conector solto)' },
        ],
      },
    },
    {
      id: 'NTC',
      type: 'ntc',
      a: [20, 0],
      b: [20, 12],
      label: 'Sensor',
      params: { temperature: 20, r25: 10000, beta: 3500, dissipation: 0.05, thermalTime: 0.05 },
      control: {
        param: 'temperature',
        label: 'Temperatura da água do motor',
        kind: 'slider',
        min: -10,
        max: 120,
        step: 1,
        unit: '°C',
      },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [10, 0],
        [10, -4],
        [28, -4],
        [28, 0],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [28, 0],
      b: [28, 12],
      label: 'Curto',
      control: { param: 'closed', label: 'Fio encostado na massa', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [28, 12],
        [20, 12],
        [0, 12],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 12] },
  ],
  probes: [{ id: 'VS', kind: 'voltage', plus: 'R1.b', minus: 'GND', label: 'Sinal na central' }],
  goals: [
    {
      id: 'frio',
      description: 'Motor frio, a 20 °C: perto de 2,75 V.',
      check: { readout: 'VS', op: 'between', value: [2.7, 2.8] },
    },
    {
      id: 'quente',
      description: 'Motor quente, a 90 °C: perto de 0,55 V.',
      check: { readout: 'VS', op: 'between', value: [0.5, 0.6] },
      solution: { 'NTC.temperature': 90 },
    },
    {
      id: 'aberto',
      description: 'Com o fio interrompido, a central lê 5 V.',
      check: { readout: 'VS', op: '>', value: 4.95 },
      solution: { 'RF.resistance': 1e8 },
    },
    {
      id: 'curto',
      description: 'Com o fio em curto com a massa, a central lê 0 V.',
      check: { readout: 'VS', op: '<', value: 0.05 },
      solution: { 'S1.closed': true },
    },
  ],
});
