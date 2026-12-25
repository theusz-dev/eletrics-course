import { defineCircuit } from '../../engine';

/**
 * 27.6: the thermistor of a phone battery. The charger feeds the NTC pin
 * from 1,8 V through 10 kΩ; the 10 kΩ NTC inside the pack (B = 3.950 K, a
 * common value) pulls it down as it warms. 0,90 V at 25 °C, about 0,55 V
 * at 45 °C, about 1,39 V at 0 °C. A broken pin leaves 1,8 V, and the phone
 * says it cannot recognise the battery or will not charge.
 */
export default defineCircuit({
  id: 'm27/ntc-da-bateria',
  title: 'O termistor da bateria',
  description:
    'O carregador alimenta o pino NTC da bateria com 1,8 V através de um resistor de 10 kΩ. Dentro da bateria, um termistor NTC de 10 kΩ vai ao terra. A 25 °C o pino fica em 0,90 V; a 45 °C, em cerca de 0,55 V; a 0 °C, em cerca de 1,39 V. Com o contato do pino aberto, a tensão sobe a 1,8 V e o celular não reconhece a bateria.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'V18',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 18],
      label: 'Referência 1,8 V do carregador',
      params: { voltage: 1.8 },
    },
    {
      id: 'RPU',
      type: 'resistor',
      a: [0, 0],
      b: [12, 0],
      label: '10 kΩ',
      params: { resistance: 10000, watts: 0.05 },
    },
    {
      id: 'S1',
      type: 'switch',
      a: [12, 0],
      b: [22, 0],
      label: 'Contato do pino NTC',
      params: { closed: true },
      control: { param: 'closed', label: 'Contato do pino NTC', kind: 'toggle' },
    },
    {
      id: 'TH',
      type: 'ntc',
      a: [22, 0],
      b: [22, 18],
      label: 'NTC da bateria',
      params: { temperature: 25, r25: 10000, beta: 3950 },
      control: {
        param: 'temperature',
        label: 'Temperatura da bateria',
        kind: 'slider',
        min: -10,
        max: 60,
        step: 1,
        unit: '°C',
      },
    },
    {
      id: 'WG',
      type: 'wire',
      points: [
        [22, 18],
        [0, 18],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 18] },
  ],
  probes: [
    {
      id: 'VNTC',
      kind: 'voltage',
      plus: 'S1.a',
      minus: 'GND',
      label: 'Tensão no pino NTC da placa',
    },
  ],
  goals: [
    {
      id: '25-graus',
      description: 'A 25 °C, o pino fica em 0,90 V.',
      check: { readout: 'VNTC', op: 'between', value: [0.88, 0.92] },
    },
    {
      id: '45-graus',
      description: 'A 45 °C, cai para perto de 0,55 V.',
      check: { readout: 'VNTC', op: 'between', value: [0.53, 0.56] },
      solution: { 'TH.temperature': 45 },
    },
    {
      id: '0-graus',
      description: 'A 0 °C, sobe para perto de 1,39 V.',
      check: { readout: 'VNTC', op: 'between', value: [1.37, 1.41] },
      solution: { 'TH.temperature': 0 },
    },
    {
      id: 'aberto',
      description: 'Com o contato aberto, a placa lê 1,8 V.',
      check: { readout: 'VNTC', op: '>', value: 1.79 },
      solution: { 'S1.closed': false },
    },
  ],
});
