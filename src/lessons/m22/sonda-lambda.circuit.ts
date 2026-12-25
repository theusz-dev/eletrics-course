import { defineCircuit } from '../../engine';

/** 22.5: narrow-band lambda sensor and the bias voltage the computer applies to it. */
export default defineCircuit({
  id: 'm22/sonda-lambda',
  title: 'Sonda lambda no osciloscópio',
  description:
    'A sonda lambda no escapamento gera o próprio sinal. A central aplica ao fio uma tensão de referência de 0,45 V por um resistor muito alto, que só aparece quando a sonda não responde. Você muda a mistura, o estado da sonda e o aquecimento.',
  analysis: { kind: 'transient', dt: 2e-3, speed: 1 },
  elements: [
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 12],
      label: 'Referência',
      params: { voltage: 0.45 },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [0, 0],
      b: [12, 0],
      label: 'Na central',
      params: { resistance: 1e6 },
    },
    {
      id: 'O2',
      type: 'lambda-sensor',
      a: [12, 0],
      b: [12, 12],
      label: 'Sonda',
      control: [
        {
          param: 'mixture',
          label: 'Mistura',
          kind: 'select',
          options: [
            { value: 'malha-fechada', label: 'Central corrigindo (normal)' },
            { value: 'pobre', label: 'Presa pobre' },
            { value: 'rica', label: 'Presa rica' },
          ],
        },
        {
          param: 'fault',
          label: 'Estado da sonda',
          kind: 'select',
          options: [
            { value: 'nenhum', label: 'Boa' },
            { value: 'preguicosa', label: 'Envelhecida (lenta)' },
            { value: 'morta', label: 'Sem resposta' },
          ],
        },
        { param: 'hot', label: 'Sonda aquecida', kind: 'toggle' },
      ],
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [12, 12],
        [0, 12],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 12] },
  ],
  probes: [{ id: 'VS', kind: 'voltage', plus: 'O2.a', minus: 'GND', label: 'Sinal da sonda' }],
  goals: [
    {
      id: 'rica',
      description: 'Mistura rica: perto de 0,85 V.',
      check: { readout: 'VS', op: 'between', value: [0.8, 0.9] },
      solution: { 'O2.mixture': 'rica' },
      at: 0.1,
    },
    {
      id: 'pobre',
      description: 'Mistura pobre: perto de 0,1 V.',
      check: { readout: 'VS', op: 'between', value: [0.08, 0.13] },
      solution: { 'O2.mixture': 'pobre' },
      at: 0.1,
    },
    {
      id: 'fria',
      description: 'Sonda fria: o fio fica nos 0,45 V da referência.',
      check: { readout: 'VS', op: 'between', value: [0.44, 0.46] },
      solution: { 'O2.hot': false },
      at: 0.1,
    },
  ],
});
