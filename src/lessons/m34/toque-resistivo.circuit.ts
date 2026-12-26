import { defineCircuit } from '../../engine';

/**
 * 34.8: reading the X position on a 4-wire resistive panel. The X film is a
 * 500 Ω resistive layer with 5 V across it, drawn as a potentiometer whose
 * wiper is the point where the finger presses. Pressing joins the Y film
 * (400 Ω) to that point, and the Y film carries the voltage to the
 * converter input, which has 100 kΩ to ground so it reads 0 V with no
 * touch. A quarter of the width reads about 1,24 V, code 254 of 1.023.
 * Values are checked in ./m34.test.ts.
 */
export default defineCircuit({
  id: 'm34/toque-resistivo',
  title: 'Tela de toque resistiva lendo a posição X',
  description:
    'Uma fonte de 5 V alimenta as duas pontas da película X, uma camada resistiva de 500 Ω desenhada como um potenciômetro: o cursor é o ponto onde o dedo aperta. Quando o dedo aperta, a película Y, de 400 Ω, encosta nesse ponto e leva a tensão até a entrada do conversor analógico-digital, que tem 100 kΩ para o negativo. Sem toque, a entrada lê 0 V. Com o dedo a um quarto da largura, lê cerca de 1,24 V; no meio, cerca de 2,49 V.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'PX',
      type: 'potentiometer',
      at: [10, 8],
      label: 'Película X',
      params: { resistance: 500, position: 0.5 },
      control: {
        param: 'position',
        label: 'Posição do dedo (da esquerda para a direita)',
        kind: 'slider',
        min: 0,
        max: 1,
        step: 0.01,
      },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [6, 8],
        [6, 16],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [14, 8],
        [18, 8],
      ],
    },
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [18, 8],
      b: [18, 16],
      label: 'Referência 5 V',
      params: { voltage: 5 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [10, 5],
        [10, 2],
        [22, 2],
      ],
    },
    {
      id: 'SW',
      type: 'switch',
      a: [22, 2],
      b: [28, 2],
      label: 'Toque',
      params: { closed: true },
      control: { param: 'closed', label: 'Dedo apertando a tela', kind: 'toggle' },
    },
    {
      id: 'RY',
      type: 'resistor',
      a: [28, 2],
      b: [34, 2],
      label: 'Película Y',
      params: { resistance: 400 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [34, 2],
        [38, 2],
        [38, 8],
      ],
    },
    {
      id: 'RIN',
      type: 'resistor',
      a: [38, 8],
      b: [38, 16],
      label: 'Entrada do conversor, 100 kΩ',
      params: { resistance: 100000 },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [38, 16],
        [18, 16],
        [6, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [6, 16] },
  ],
  probes: [
    {
      id: 'VADC',
      kind: 'voltage',
      plus: 'RIN.a',
      minus: 'GND',
      label: 'Tensão lida pelo conversor',
    },
  ],
  goals: [
    {
      id: 'quarto',
      description: 'Ponha o dedo a um quarto da largura: o conversor lê cerca de 1,24 V.',
      check: { readout: 'VADC', op: 'between', value: [1.22, 1.26] },
      solution: { 'PX.position': 0.25 },
    },
    {
      id: 'solto',
      description:
        'Tire o dedo da tela: a entrada cai para 0 V, e o controlador sabe que não há toque.',
      check: { readout: 'VADC', op: '<', value: 0.01 },
      solution: { 'SW.closed': false },
    },
  ],
});
