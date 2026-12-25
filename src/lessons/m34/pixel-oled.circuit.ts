import { defineCircuit } from '../../engine';

/**
 * 34.6: the 2T1C pixel of an OLED screen. A switch stands for the switching
 * transistor of the row; while it is on, the data line sets the gate of the
 * drive transistor (a P-channel thin-film transistor) and charges the
 * storage capacitor. The drive transistor turns that voltage into the
 * current of the OLED: Id = kp/2 · (Vsg − Vth)². Currents are enlarged (a
 * real subpixel takes microamperes). With 3 V on the data line, 10 mA; with
 * 2,5 V, about 23 mA. A neighbour with a threshold of 1,3 V instead of 1 V
 * takes only 4,9 mA from the same 3 V: this is why OLED panels compensate
 * the threshold of each pixel. Values are checked in ./m34.test.ts.
 */
export default defineCircuit({
  id: 'm34/pixel-oled',
  title: 'O pixel de dois transistores do OLED',
  description:
    'A linha de dados, uma fonte ajustável de 2,5 a 4,5 V, passa por uma chave que representa o transistor de seleção da linha e chega ao gate do transistor de acionamento, de canal P, com um capacitor de armazenamento entre o gate e a alimentação de 5 V. O transistor de acionamento liga a alimentação ao ânodo do OLED, desenhado como um LED verde, com o cátodo no negativo. Quanto mais baixa a tensão de dados, mais corrente e mais luz: 10 mA com 3 V e cerca de 23 mA com 2,5 V, valores ampliados. Com a chave aberta, o capacitor guarda a tensão do gate e o pixel continua aceso igual, mesmo que a linha de dados mude.',
  analysis: { kind: 'transient', dt: 1e-4 },
  elements: [
    {
      id: 'VDATA',
      type: 'dc-voltage',
      a: [0, 4],
      b: [0, 22],
      label: 'Linha de dados',
      params: { voltage: 3 },
      control: {
        param: 'voltage',
        label: 'Tensão na linha de dados',
        kind: 'slider',
        min: 2.5,
        max: 4.5,
        step: 0.05,
        unit: 'V',
      },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 4],
        [6, 4],
      ],
    },
    {
      id: 'SEL',
      type: 'switch',
      a: [6, 4],
      b: [12, 4],
      label: 'TFT de seleção',
      params: { closed: true },
      control: { param: 'closed', label: 'Linha selecionada', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [12, 4],
        [16, 4],
        [16, 10],
        [18, 10],
      ],
    },
    {
      id: 'CST',
      type: 'capacitor',
      a: [16, 0],
      b: [16, 4],
      label: 'Capacitor de armazenamento',
      params: { capacitance: 1e-6, voltage: 16, ic: 2 },
    },
    {
      id: 'VDD',
      type: 'dc-voltage',
      a: [30, 0],
      b: [30, 22],
      label: 'Alimentação do painel, 5 V',
      params: { voltage: 5 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [30, 0],
        [21, 0],
        [16, 0],
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [21, 0],
        [21, 8],
      ],
    },
    {
      id: 'Q2',
      type: 'pmos',
      at: [20, 10],
      rot: 180,
      flip: true,
      label: 'TFT de acionamento',
      params: { vth: 1, kp: 0.02, power: 0.5 },
      control: {
        param: 'vth',
        label: 'Limiar do transistor de acionamento',
        kind: 'select',
        options: [
          { value: 1, label: 'Este pixel (1 V)' },
          { value: 1.3, label: 'O pixel vizinho (1,3 V)' },
        ],
      },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [21, 12],
        [21, 14],
      ],
    },
    {
      id: 'OLED',
      type: 'led',
      a: [21, 14],
      b: [21, 20],
      label: 'OLED',
      params: { color: 'green' },
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [21, 20],
        [21, 22],
      ],
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [30, 22],
        [21, 22],
        [0, 22],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 22] },
  ],
  probes: [
    { id: 'VGATE', kind: 'voltage', plus: 'Q2.g', minus: 'GND', label: 'Tensão no gate' },
    { id: 'IOLED', kind: 'current', element: 'OLED', label: 'Corrente no OLED' },
  ],
  goals: [
    {
      id: 'meio',
      description: 'Com 3 V na linha de dados, o OLED recebe cerca de 10 mA.',
      check: { readout: 'OLED.current', op: 'between', value: [0.0095, 0.0105] },
      at: 0.01,
    },
    {
      id: 'vizinho',
      description:
        'Troque para o limiar do pixel vizinho: com a mesma tensão, a corrente cai para cerca de 4,9 mA.',
      check: { readout: 'OLED.current', op: 'between', value: [0.0045, 0.0053] },
      solution: { 'Q2.vth': 1.3 },
      at: 0.01,
    },
  ],
});
