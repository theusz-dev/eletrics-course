/**
 * Lesson 39.1: the sensor board of the whole module (and of the workshop in
 * 39.9), described block by block. A generic Cortex-M4 in a 48-pin package,
 * in the style of the common STM32 parts: USB-C power, 3,3 V LDO, reset,
 * 8 MHz crystal, BOOT0, SWD and UART debug headers, a temperature and
 * humidity sensor on I2C, a LED and a button. No real board is copied.
 */

export type BlocoId = 'alimentacao' | 'reset' | 'clock' | 'boot' | 'depuracao' | 'perifericos';

export type Rect = readonly [x: number, y: number, w: number, h: number];

export interface Peca {
  ref: string;
  /** Position on the board drawing (viewBox 400 × 280, mm × 8 roughly). */
  at: Rect;
  /** Pads drawn on the long sides (2 for passives, more for ICs). */
  pads?: number;
}

export interface Bloco {
  id: BlocoId;
  nome: string;
  /** Lines of the schematic block (part and net names). */
  linhas: string[];
  /** MCU pins the block connects to, as printed next to the chip. */
  pinos: string[];
  pecas: Peca[];
  /** Area of the block on the schematic sheet (viewBox 400 × 300). */
  folha: Rect;
  /** What the firmware takes from this block. */
  firmware: string[];
}

export const BLOCOS: Bloco[] = [
  {
    id: 'alimentacao',
    nome: 'Alimentação',
    linhas: [
      'J1 USB-C → VBUS (5 V)',
      'U2 LDO 3,3 V 500 mA',
      'C1, C2 10 µF',
      'C3 a C6 100 nF',
      'FB1 + C7 → +3V3A',
    ],
    pinos: ['VDD', 'VDDA', 'VSS'],
    pecas: [
      { ref: 'J1', at: [10, 112, 30, 44], pads: 0 },
      { ref: 'U2', at: [60, 118, 26, 20], pads: 3 },
      { ref: 'C1', at: [50, 88, 14, 8] },
      { ref: 'C2', at: [92, 88, 14, 8] },
      { ref: 'FB1', at: [110, 118, 14, 8] },
      { ref: 'C7', at: [130, 118, 12, 8] },
    ],
    folha: [10, 10, 135, 80],
    firmware: [
      'O chip roda a 3,3 V: é o nível alto de todos os pinos e o fundo de escala do ADC.',
      'VDDA, a alimentação do ADC, passa por um filtro (FB1 e C7): a referência do ADC é 3,3 V.',
      'O regulador dá no máximo 500 mA: é o orçamento de corrente de tudo que o firmware ligar.',
      'O nível do brown-out (o reset por tensão baixa) se configura no firmware e tem de ficar acima do mínimo do chip.',
    ],
  },
  {
    id: 'reset',
    nome: 'Reset',
    linhas: ['R1 10 kΩ NRST → +3V3', 'C8 100 nF NRST → GND', 'SW1 botão RESET'],
    pinos: ['NRST'],
    pecas: [
      { ref: 'SW1', at: [56, 196, 28, 28], pads: 0 },
      { ref: 'R1', at: [96, 200, 14, 7] },
      { ref: 'C8', at: [96, 214, 14, 7] },
    ],
    folha: [10, 100, 135, 58],
    firmware: [
      'NRST em 0 segura o chip parado; o botão SW1 e a sonda de depuração usam esse pino.',
      'O firmware lê a causa do último reset (pino, brown-out, watchdog, software) num registrador: grave isso no log.',
    ],
  },
  {
    id: 'clock',
    nome: 'Clock',
    linhas: ['Y1 cristal 8 MHz', 'C9, C10 12 pF → GND', 'OSC_IN, OSC_OUT'],
    pinos: ['OSC_IN', 'OSC_OUT'],
    pecas: [
      { ref: 'Y1', at: [134, 188, 30, 12], pads: 2 },
      { ref: 'C9', at: [128, 208, 12, 7] },
      { ref: 'C10', at: [156, 208, 12, 7] },
    ],
    folha: [10, 168, 135, 58],
    firmware: [
      'HSE = 8 MHz: é o número que entra na conta do PLL para chegar ao clock do processador.',
      'Se o cristal não partir, o firmware deve perceber (tempo limite no bit de pronto) e avisar, em vez de travar.',
    ],
  },
  {
    id: 'boot',
    nome: 'Boot',
    linhas: ['R2 10 kΩ BOOT0 → GND', 'BOOT0 = 0: roda da flash'],
    pinos: ['BOOT0'],
    pecas: [{ ref: 'R2', at: [252, 200, 14, 7] }],
    folha: [10, 236, 135, 54],
    firmware: [
      'BOOT0 em 0 no reset: o chip roda o seu programa da flash. Em 1, roda o gravador de fábrica (bootloader).',
      'Sem o resistor, o pino flutua e a placa às vezes não roda o firmware.',
    ],
  },
  {
    id: 'depuracao',
    nome: 'Depuração',
    linhas: ['J2 SWD: SWDIO, SWCLK,', '  NRST, 3V3, GND', 'J3 UART: TX, RX, GND'],
    pinos: ['PA13 SWDIO', 'PA14 SWCLK', 'PA9 TX', 'PA10 RX'],
    pecas: [
      { ref: 'J2', at: [352, 56, 22, 62], pads: 5 },
      { ref: 'J3', at: [352, 136, 22, 40], pads: 3 },
    ],
    folha: [262, 10, 128, 74],
    firmware: [
      'PA13 e PA14 são a porta SWD: se o firmware usar esses pinos como GPIO, a sonda perde a placa.',
      'A USART1 (PA9 TX, PA10 RX) vai para J3: é por ela que sai o log e o "olá" do bring-up.',
    ],
  },
  {
    id: 'perifericos',
    nome: 'Periféricos',
    linhas: [
      'U3 sensor I2C (0x44)',
      'R3, R4 4,7 kΩ → +3V3',
      'D1 LED + R5 330 Ω',
      'SW2 botão → GND',
      'R6 10 kΩ → +3V3',
    ],
    pinos: ['PB6 SCL', 'PB7 SDA', 'PA5 LED', 'PC13 BOTÃO'],
    pecas: [
      { ref: 'U3', at: [282, 26, 30, 30], pads: 3 },
      { ref: 'R3', at: [282, 64, 14, 7] },
      { ref: 'R4', at: [300, 64, 14, 7] },
      { ref: 'D1', at: [292, 196, 10, 16] },
      { ref: 'R5', at: [310, 200, 14, 7] },
      { ref: 'SW2', at: [296, 226, 26, 26], pads: 0 },
      { ref: 'R6', at: [330, 236, 14, 7] },
    ],
    folha: [262, 94, 128, 196],
    firmware: [
      'LED em PA5, ativo em nível alto: escrever 1 acende.',
      'Botão em PC13, ativo em nível baixo: apertado lê 0. O pull-up já está na placa (R6).',
      'Sensor na I2C1 (PB6 e PB7), endereço 0x44. Os pull-ups R3 e R4 estão na placa: não precisa ligar os internos.',
    ],
  },
];

/** The MCU on the board drawing. */
export const MCU: Rect = [168, 96, 70, 70];

export interface Missao {
  pergunta: string;
  bloco: BlocoId;
  resposta: string;
}

/** What a firmware person looks for in a new schematic. */
export const MISSOES: Missao[] = [
  {
    pergunta: 'Em que pino está o LED, e ele acende com 1 ou com 0?',
    bloco: 'perifericos',
    resposta: 'PA5, ativo em nível alto: o LED vai do pino ao terra pelo R5.',
  },
  {
    pergunta: 'Qual é a frequência que entra na configuração do clock?',
    bloco: 'clock',
    resposta: 'O cristal Y1 é de 8 MHz: HSE = 8 MHz.',
  },
  {
    pergunta: 'Quais pinos o firmware não pode usar sem perder a depuração?',
    bloco: 'depuracao',
    resposta: 'PA13 (SWDIO) e PA14 (SWCLK), ligados ao conector J2.',
  },
  {
    pergunta: 'Qual tensão corresponde ao valor máximo do conversor AD?',
    bloco: 'alimentacao',
    resposta: 'VDDA, 3,3 V filtrados por FB1 e C7: o fundo de escala do ADC.',
  },
  {
    pergunta: 'O que garante que a placa rode o seu programa, e não o gravador de fábrica?',
    bloco: 'boot',
    resposta: 'R2 segura BOOT0 em 0 no reset: o chip roda da flash.',
  },
  {
    pergunta: 'Que sinal a sonda de depuração usa para reiniciar o chip?',
    bloco: 'reset',
    resposta: 'NRST, que também vai ao botão SW1 e tem R1 e C8.',
  },
];

export function bloco(id: BlocoId): Bloco {
  return BLOCOS.find((b) => b.id === id)!;
}

export function conferirMissao(i: number, escolhido: BlocoId): boolean {
  return MISSOES[i]?.bloco === escolhido;
}

/** Block of a part reference ("R5" → perifericos). */
export function blocoDaPeca(ref: string): BlocoId | undefined {
  return BLOCOS.find((b) => b.pecas.some((p) => p.ref === ref))?.id;
}

/** Bounding box of a block on the board (with a small margin). */
export function areaNaPlaca(b: Bloco, margin = 4): Rect {
  const xs = b.pecas.flatMap((p) => [p.at[0], p.at[0] + p.at[2]]);
  const ys = b.pecas.flatMap((p) => [p.at[1], p.at[1] + p.at[3]]);
  const x = Math.min(...xs) - margin;
  const y = Math.min(...ys) - margin;
  return [x, y, Math.max(...xs) + margin - x, Math.max(...ys) + margin - y];
}
