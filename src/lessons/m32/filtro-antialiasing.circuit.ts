import { defineCircuit } from '../../engine';

/**
 * 32.6: the anti-aliasing filter between an analog microphone preamp and an
 * ADC that samples at 16 kHz. Two RC stages of about 4,8 kHz each (1 kΩ with
 * 33 nF, then 10 kΩ with 3,3 nF: the second resistor is ten times larger so
 * it barely loads the first stage). S1 takes the second capacitor out. With
 * both stages, 1 kHz passes almost whole, 12 kHz (which would fold back to
 * 4 kHz) drops to about a seventh; with one stage, only to about a third.
 * Values are checked in ./m32.test.ts.
 */
export default defineCircuit({
  id: 'm32/filtro-antialiasing',
  title: 'O filtro antes do conversor',
  description:
    'O sinal do pré-amplificador do microfone passa por dois filtros passa-baixas RC antes de chegar à entrada do conversor analógico-digital, que amostra 16.000 vezes por segundo. O primeiro estágio tem 1 kΩ e 33 nF; o segundo, 10 kΩ e 3,3 nF, e a chave S1 liga ou desliga o capacitor dele. O gráfico vai de 100 Hz a 40 kHz e mostra quanto do sinal chega ao conversor. Com os dois estágios, a voz até 1 kHz passa quase inteira, 4 kHz chega com pouco mais da metade e 12 kHz, que o conversor confundiria com 4 kHz, cai para perto de um sétimo. Com só um estágio, 12 kHz ainda chega com cerca de um terço.',
  analysis: { kind: 'ac-sweep', source: 'MIC', fStart: 100, fStop: 40000, points: 161 },
  elements: [
    {
      id: 'MIC',
      type: 'ac-voltage',
      a: [0, 0],
      b: [0, 12],
      label: 'Pré-amplificador do microfone',
      params: { amplitude: 1, frequency: 1000 },
    },
    { id: 'G1', type: 'ground', at: [0, 12] },
    {
      id: 'R1',
      type: 'resistor',
      a: [0, 0],
      b: [10, 0],
      label: '1 kΩ',
      params: { resistance: 1000 },
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [10, 0],
      b: [10, 12],
      label: '33 nF',
      params: { capacitance: 33e-9 },
    },
    { id: 'G2', type: 'ground', at: [10, 12] },
    {
      id: 'R2',
      type: 'resistor',
      a: [10, 0],
      b: [20, 0],
      label: '10 kΩ',
      params: { resistance: 10000 },
    },
    {
      id: 'S1',
      type: 'switch',
      a: [20, 0],
      b: [20, 6],
      label: 'Segundo estágio',
      params: { closed: true },
      control: { param: 'closed', label: 'Segundo estágio ligado', kind: 'toggle' },
    },
    {
      id: 'C2',
      type: 'capacitor',
      a: [20, 6],
      b: [20, 12],
      label: '3,3 nF',
      params: { capacitance: 3.3e-9 },
    },
    { id: 'G3', type: 'ground', at: [20, 12] },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [20, 0],
        [28, 0],
      ],
    },
  ],
  probes: [
    { id: 'VADC', kind: 'voltage', plus: 'R2.b', minus: 'GND', label: 'Entrada do conversor' },
  ],
});
