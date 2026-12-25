import { defineCircuit } from '../../engine';

/**
 * 18.1: the series lamp of a repair bench. The appliance under test gets its
 * mains through a 100 W incandescent lamp, which limits the current of a
 * short to less than one ampere; closing S1 takes the lamp out, and then a
 * short trips the breaker. The numbers the lesson quotes are checked in
 * ./m18.test.ts.
 */
export const APPLIANCES_ON_TEST = [
  { value: 0.1, label: 'Aparelho em curto' },
  { value: 13.44, label: 'Ferro bom, de 1.200 W' },
  { value: 806, label: 'Rádio bom, de 20 W' },
  { value: 1e8, label: 'Aparelho aberto (não liga)' },
];

export default defineCircuit({
  id: 'm18/lampada-em-serie',
  title: 'Lâmpada em série na bancada de teste',
  description:
    'A tomada de 127 V passa por um disjuntor de 10 A e por uma lâmpada incandescente de 100 W antes de chegar ao aparelho em teste. Uma chave em paralelo com a lâmpada pode tirá-la do caminho. Com o aparelho em curto, a lâmpada acende com brilho total e a corrente fica em 0,79 A. Sem a lâmpada, o mesmo curto desarma o disjuntor.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    {
      id: 'REDE',
      type: 'mains',
      at: [-5, 14],
      label: 'Tomada 127 V',
      params: { voltage: 127, impedance: 0.3 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [-3, 12],
        [4, 12],
        [4, 4],
        [6, 4],
      ],
    },
    {
      id: 'DJ',
      type: 'breaker',
      a: [6, 4],
      b: [13, 4],
      label: 'Disjuntor',
      params: { rating: 10, curve: 'C', closed: true },
      control: { param: 'closed', label: 'Disjuntor', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [13, 4],
        [19, 4],
      ],
    },
    {
      id: 'LS',
      type: 'lamp',
      a: [19, 4],
      b: [29, 4],
      label: 'Lâmpada em série',
      params: { voltage: 127, power: 100 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [19, 4],
        [19, -1],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [19, -1],
      b: [29, -1],
      label: 'Tira a lâmpada',
      params: { closed: false },
      control: { param: 'closed', label: 'Ligar direto, sem a lâmpada', kind: 'toggle' },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [29, -1],
        [29, 4],
      ],
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [29, 4],
        [37, 4],
        [37, 5],
      ],
    },
    {
      id: 'AP',
      type: 'resistor',
      a: [37, 5],
      b: [37, 13],
      label: 'Aparelho',
      params: { resistance: 0.1, watts: 1e6 },
      control: {
        param: 'resistance',
        label: 'Aparelho em teste',
        kind: 'select',
        options: APPLIANCES_ON_TEST,
      },
    },
    {
      id: 'WN',
      type: 'wire',
      label: 'Neutro',
      points: [
        [-3, 14],
        [37, 14],
        [37, 13],
      ],
    },
  ],
  probes: [
    { id: 'I', kind: 'current', element: 'DJ', label: 'Corrente' },
    { id: 'VA', kind: 'voltage', plus: 'AP.a', minus: 'AP.b', label: 'Tensão no aparelho' },
  ],
  goals: [
    {
      id: 'curto-limitado',
      description: 'Com o aparelho em curto, a lâmpada segura a corrente perto de 0,8 A.',
      check: { readout: 'I', op: 'between', value: [0.75, 0.82] },
      at: 2,
    },
    {
      id: 'sem-lampada',
      description: 'Sem a lâmpada, o curto desarma o disjuntor.',
      check: { readout: 'DJ.tripped', op: '==', value: true },
      at: 2,
      solution: { 'S1.closed': true },
    },
  ],
});
