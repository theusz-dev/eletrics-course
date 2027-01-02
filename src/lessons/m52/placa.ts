/**
 * The undocumented board of module 52: a four-channel controller that the
 * course built and "lost" the documentation of. 80 × 50 mm, seen from the top
 * (origin top-left, mm). The same layout feeds the 2D map of lesson 52.2 and
 * the 3D part `undocumented-board`. Markings are the real ones a student would
 * read on these chips; the 3D model shows generic codes (no brands in 3D).
 */

export type Funcao =
  | 'microcontrolador'
  | 'flash-spi'
  | 'regulador'
  | 'rs485'
  | 'mosfet'
  | 'cristal'
  | 'conector'
  | 'pads';

export const FUNCOES: { id: Funcao; texto: string }[] = [
  { id: 'microcontrolador', texto: 'Microcontrolador' },
  { id: 'flash-spi', texto: 'Memória flash SPI' },
  { id: 'regulador', texto: 'Regulador de tensão' },
  { id: 'rs485', texto: 'Transceptor RS-485' },
  { id: 'mosfet', texto: 'Transistor de saída (MOSFET)' },
  { id: 'cristal', texto: 'Cristal (clock)' },
  { id: 'conector', texto: 'Conector de alimentação e saídas' },
  { id: 'pads', texto: 'Pads de teste sem conector' },
];

export interface Peca {
  ref: string;
  /** Centre on the board (mm, top-left origin). */
  at: [number, number];
  /** Size of the outline on the map (mm). */
  size: [number, number];
  encapsulamento: string;
  /** What is printed on the part, as the student reads it with a magnifier. */
  marcacao: string;
  funcao: Funcao;
  /** What the markings and the datasheet tell, shown after the right answer. */
  descoberta: string;
  /** What the traces around it show. */
  pistas: string;
}

export const PLACA = { largura: 80, altura: 50 };

export const PECAS: Peca[] = [
  {
    ref: 'U1',
    at: [40, 24],
    size: [12, 12],
    encapsulamento: 'LQFP-64 (64 terminais, 10 × 10 mm)',
    marcacao: 'STM32F401 RCT6',
    funcao: 'microcontrolador',
    descoberta:
      'Microcontrolador ARM Cortex-M4 de 84 MHz, 256 KB de flash e 64 KB de RAM. A folha de dados dá a função de cada um dos 64 pinos.',
    pistas:
      'O maior chip, no centro; quase todas as trilhas saem ou chegam nele. Um cristal fica colado a dois pinos vizinhos.',
  },
  {
    ref: 'U2',
    at: [62, 14],
    size: [5, 6],
    encapsulamento: 'SOIC-8 largo (5,3 mm)',
    marcacao: '25Q32JVSIQ',
    funcao: 'flash-spi',
    descoberta:
      'Flash serial de 32 Mbit (4 MB), família 25Q da Winbond. Pinos: 1 CS, 2 DO, 3 WP, 4 GND, 5 DI, 6 CLK, 7 HOLD, 8 VCC. Responde ao comando 0x9F com EF 40 16.',
    pistas:
      'Oito pinos, quatro trilhas indo para o mesmo canto do microcontrolador, onde ficam os pinos do SPI1. Um capacitor de 100 nF entre os pinos 8 e 4.',
  },
  {
    ref: 'U3',
    at: [16, 12],
    size: [7, 6.5],
    encapsulamento: 'SOT-223 (3 terminais e uma aba)',
    marcacao: 'AMS1117 3.3',
    funcao: 'regulador',
    descoberta:
      'Regulador linear de 3,3 V e até 1 A. Entrada no pino 3, saída no pino 2 e na aba, terra no pino 1.',
    pistas:
      'Fica entre o borne de 12 V e o resto da placa, com um capacitor eletrolítico de cada lado. A aba larga é ligada a uma área grande de cobre, para dissipar calor.',
  },
  {
    ref: 'U4',
    at: [62, 36],
    size: [5, 4],
    encapsulamento: 'SOIC-8 (3,9 mm)',
    marcacao: 'SP3485EN',
    funcao: 'rs485',
    descoberta:
      'Transceptor RS-485 de 3,3 V. Os pinos 6 e 7 (A e B) vão para o borne de comunicação; 1 (RO), 2 e 3 (direção) e 4 (DI) vão para o microcontrolador.',
    pistas:
      'Dois pinos saem para o borne de 2 vias J5, na borda direita, por trilhas paralelas, lado a lado, e um resistor de 120 Ω fica entre elas.',
  },
  {
    ref: 'Q1',
    at: [24, 42],
    size: [3, 2.6],
    encapsulamento: 'SOT-23 (3 terminais)',
    marcacao: 'código curto de 3 caracteres',
    funcao: 'mosfet',
    descoberta:
      'Chip pequeno demais para o nome inteiro: o código se procura numa tabela de códigos SMD. O circuito confirma: porta ligada ao microcontrolador por um resistor, dreno no borne de saída e fonte no terra. É um MOSFET canal N, um de quatro iguais (Q1 a Q4).',
    pistas:
      'Quatro iguais, em fila, cada um com um resistor até o microcontrolador e uma trilha grossa até o borne de saída.',
  },
  {
    ref: 'Y1',
    at: [28, 17],
    size: [11, 4.7],
    encapsulamento: 'Cristal HC-49/S, dois terminais (11 × 4,7 mm)',
    marcacao: '8.000',
    funcao: 'cristal',
    descoberta:
      'Cristal de 8 MHz para o oscilador externo (HSE) do microcontrolador. Com ele, o firmware pode usar o PLL e chegar a 84 MHz.',
    pistas:
      'Colado nos pinos 5 e 6 do microcontrolador (OSC_IN e OSC_OUT), com dois capacitores pequenos para o terra.',
  },
  {
    ref: 'J1',
    at: [6, 25],
    size: [8, 31],
    encapsulamento: 'Borne de parafuso de 6 vias, passo de 5,08 mm',
    marcacao: '+12V GND S1 S2 S3 S4 (na serigrafia)',
    funcao: 'conector',
    descoberta:
      'Entrada de 12 V e as quatro saídas dos MOSFETs. As cargas ligam entre +12 V e cada saída, e o transistor fecha o caminho para o terra.',
    pistas: 'Trilhas largas: por aqui passa a corrente das cargas.',
  },
  {
    ref: 'J3',
    at: [52, 45.5],
    size: [11, 3],
    encapsulamento: '4 furos em linha, passo de 2,54 mm, sem conector',
    marcacao: 'J3 (sem nomes nos pinos)',
    funcao: 'pads',
    descoberta:
      'Quatro furos lado a lado, perto do microcontrolador, com um deles ligado ao plano de terra: forte candidato a serial de fábrica (TX, RX, terra e 3,3 V). A aula 52.3 confirma.',
    pistas:
      'O furo 1 tem a ilha quadrada, que marca o pino 1, e uma trilha até a saída do regulador. O furo 4 tem quatro pontes finas para o plano de terra.',
  },
  {
    ref: 'J4',
    at: [70, 24],
    size: [3, 13],
    encapsulamento: '5 pads dourados em coluna, sem furo',
    marcacao: 'J4',
    funcao: 'pads',
    descoberta:
      'Cinco pads que vão para os pinos PA13 e PA14 (SWDIO e SWCLK), o reset, o terra e 3,3 V: a porta de depuração SWD, usada na fábrica para gravar o chip.',
    pistas: 'Duas trilhas finas vão direto para dois pinos vizinhos no canto do microcontrolador.',
  },
];

export const peca = (ref: string): Peca => {
  const p = PECAS.find((x) => x.ref === ref);
  if (!p) throw new Error(`Peça desconhecida: ${ref}`);
  return p;
};

/** Block diagram edges, shown once every part is identified. */
export const BLOCOS: { de: string; para: string; como: string }[] = [
  { de: 'J1 (12 V)', para: 'U3 regulador', como: '12 V' },
  { de: 'U3 regulador', para: 'U1 microcontrolador', como: '3,3 V' },
  { de: 'Y1 cristal', para: 'U1 microcontrolador', como: '8 MHz' },
  { de: 'U1 microcontrolador', para: 'U2 flash', como: 'SPI' },
  { de: 'U1 microcontrolador', para: 'U4 RS-485', como: 'UART' },
  { de: 'U1 microcontrolador', para: 'Q1–Q4 MOSFETs', como: '4 GPIO' },
  { de: 'Q1–Q4 MOSFETs', para: 'J1 saídas', como: 'até 12 V' },
  { de: 'J3 e J4', para: 'U1 microcontrolador', como: 'serial e SWD' },
];

/** How many parts are identified right in an answer map. */
export function acertos(respostas: Record<string, Funcao | undefined>): number {
  return PECAS.filter((p) => respostas[p.ref] === p.funcao).length;
}
