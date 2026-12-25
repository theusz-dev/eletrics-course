import { defineCircuit } from '../../engine';

/**
 * 34.4: one subpixel of an active-matrix LCD. The gate line pulses to +15 V
 * while its row is written and sits at −5 V for the rest of the frame; the
 * thin-film transistor then connects the data line to the pixel, and the
 * storage capacitor (with the liquid crystal, drawn together as 1 µF,
 * enlarged) keeps the voltage until the next frame. The row is selected
 * for 1/10 of each 60 Hz frame here (in a real screen, 1/1.080). A healthy
 * pixel keeps its voltage; a leaking one (20 kΩ) loses about half of it
 * before the next frame, and the subpixel flickers. Runs 20 times slower
 * than real time. Values are checked in ./m34.test.ts.
 */
export default defineCircuit({
  id: 'm34/subpixel-tft',
  title: 'Um subpixel de matriz ativa',
  description:
    'A linha de varredura, um gerador de pulsos, liga o gate de um transistor de filme fino com +15 V durante 1/10 de cada quadro de 60 Hz e o desliga com −5 V no resto do tempo. Ligado, o transistor conecta a linha de dados, uma fonte ajustável de 0 a 5 V, ao pixel. O pixel é o capacitor de armazenamento junto com o cristal líquido, 1 µF ampliado, em paralelo com a resistência de isolação dele. Com isolação boa, a tensão do pixel fica parada até o próximo quadro; com o pixel vazando (20 kΩ), ela cai para cerca da metade antes do pulso seguinte. A simulação roda 20 vezes mais devagar que o tempo real.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.05 },
  elements: [
    {
      id: 'VG',
      type: 'pulse-voltage',
      a: [4, 10],
      b: [4, 20],
      label: 'Linha de varredura',
      params: { high: 15, low: -5, frequency: 60, duty: 0.1 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [4, 10],
        [14, 10],
      ],
    },
    {
      id: 'Q1',
      type: 'nmos',
      at: [16, 10],
      label: 'TFT',
      params: { vth: 2, kp: 0.001, power: 0.5, vgsMax: 30 },
    },
    {
      id: 'VD',
      type: 'dc-voltage',
      a: [28, 4],
      b: [28, 20],
      label: 'Linha de dados',
      params: { voltage: 4 },
      control: {
        param: 'voltage',
        label: 'Tensão na linha de dados (tom do subpixel)',
        kind: 'slider',
        min: 0,
        max: 5,
        step: 0.1,
        unit: 'V',
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [28, 4],
        [17, 4],
        [17, 8],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [17, 12],
        [17, 14],
        [22, 14],
      ],
    },
    {
      id: 'CS',
      type: 'capacitor',
      a: [17, 14],
      b: [17, 20],
      label: 'Pixel (1 µF)',
      params: { capacitance: 1e-6, voltage: 25 },
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [22, 14],
      b: [22, 20],
      label: 'Isolação do pixel',
      params: { resistance: 1e8 },
      control: {
        param: 'resistance',
        label: 'Isolação do pixel',
        kind: 'select',
        options: [
          { value: 1e8, label: 'Boa (100 MΩ)' },
          { value: 20000, label: 'Vazando (20 kΩ)' },
        ],
      },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [28, 20],
        [22, 20],
        [17, 20],
        [4, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [4, 20] },
  ],
  probes: [
    { id: 'VPIX', kind: 'voltage', plus: 'CS.a', minus: 'GND', label: 'Tensão no pixel' },
    { id: 'VGATE', kind: 'voltage', plus: 'Q1.g', minus: 'GND', label: 'Linha de varredura' },
  ],
});
