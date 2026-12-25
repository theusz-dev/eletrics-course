import { defineCircuit } from '../../engine';

/**
 * 27.9: the volume button that presses itself. The input sits at 1,8 V
 * through a 100 kΩ pull-up and the button pulls it to ground. Corrosion
 * between the pin and ground makes a divider: 1,64 V with 1 MΩ, 0,90 V with
 * 100 kΩ, 0,30 V with 20 kΩ. Below about 0,63 V (35 % of 1,8 V, a common
 * input threshold) the processor reads the button as pressed.
 */
export const LEAKS = [
  { value: 1e9, label: 'Limpa' },
  { value: 1e6, label: 'Umidade (1 MΩ)' },
  { value: 100000, label: 'Corrosão leve (100 kΩ)' },
  { value: 20000, label: 'Corrosão forte (20 kΩ)' },
];

export default defineCircuit({
  id: 'm27/botao-fantasma',
  title: 'O botão que se aperta sozinho',
  description:
    'A entrada do botão de volume fica em 1,8 V por um resistor de pull-up de 100 kΩ, e o botão a leva ao terra. Uma fuga de corrosão entre o pino e o terra forma um divisor de tensão: 1,64 V com 1 MΩ, 0,90 V com 100 kΩ e 0,30 V com 20 kΩ. Abaixo de cerca de 0,63 V, o processador entende que o botão está apertado.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'V18',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 16],
      label: 'PP1V8',
      params: { voltage: 1.8 },
    },
    {
      id: 'RPU',
      type: 'resistor',
      a: [0, 0],
      b: [12, 0],
      label: 'Pull-up 100 kΩ',
      params: { resistance: 100000, watts: 0.05 },
    },
    {
      id: 'W1',
      type: 'wire',
      label: 'Entrada VOL−',
      points: [
        [12, 0],
        [26, 0],
      ],
    },
    {
      id: 'SB',
      type: 'push-button',
      a: [12, 0],
      b: [12, 16],
      label: 'Botão de volume',
      control: { param: 'pressed', label: 'Apertar o botão', kind: 'momentary' },
    },
    {
      id: 'RFUGA',
      type: 'resistor',
      a: [26, 0],
      b: [26, 16],
      label: 'Corrosão',
      params: { resistance: 1e9, watts: 0.05 },
      control: { param: 'resistance', label: 'Estado do pino', kind: 'select', options: LEAKS },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [26, 16],
        [12, 16],
        [0, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [
    { id: 'VIN', kind: 'voltage', plus: 'RFUGA.a', minus: 'GND', label: 'Tensão na entrada' },
  ],
  goals: [
    {
      id: 'limpa',
      description: 'Limpa, a entrada fica em 1,8 V.',
      check: { readout: 'VIN', op: '>', value: 1.79 },
    },
    {
      id: 'leve',
      description: 'Com 100 kΩ de corrosão, cai para 0,90 V.',
      check: { readout: 'VIN', op: 'between', value: [0.89, 0.91] },
      solution: { 'RFUGA.resistance': 100000 },
    },
    {
      id: 'fantasma',
      description: 'Com 20 kΩ, fica abaixo de 0,63 V: o processador lê o botão apertado.',
      check: { readout: 'VIN', op: '<', value: 0.63 },
      solution: { 'RFUGA.resistance': 20000 },
    },
  ],
});
