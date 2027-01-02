/**
 * Lesson 38.2: a fictitious excerpt of the three documents of a chip
 * (datasheet, reference manual and errata), and four tasks that send the
 * student looking for the answer in the right one.
 */

export const USART2_BASE = 0x4000_4400;
export const FCK = 16_000_000;

export interface RegisterRow {
  name: string;
  offset: number;
  reset: number;
  what: string;
}

export const REGISTER_MAP: readonly RegisterRow[] = [
  {
    name: 'USART_SR',
    offset: 0x00,
    reset: 0x0000_00c0,
    what: 'Estado: TXE (bit 7), TC (bit 6), RXNE (bit 5), ORE (bit 3)',
  },
  {
    name: 'USART_DR',
    offset: 0x04,
    reset: 0x0000_0000,
    what: 'Dado: escrever envia, ler recebe (bits 8:0)',
  },
  {
    name: 'USART_BRR',
    offset: 0x08,
    reset: 0x0000_0000,
    what: 'Taxa: DIV_Mantissa (bits 15:4) e DIV_Fraction (bits 3:0)',
  },
  { name: 'USART_CR1', offset: 0x0c, reset: 0x0000_0000, what: 'Controle 1' },
  { name: 'USART_CR2', offset: 0x10, reset: 0x0000_0000, what: 'Controle 2: bits de parada' },
  {
    name: 'USART_CR3',
    offset: 0x14,
    reset: 0x0000_0000,
    what: 'Controle 3: DMA e controle de fluxo',
  },
];

export interface BitRow {
  bits: string;
  name: string;
  what: string;
}

export const CR1_BITS: readonly BitRow[] = [
  { bits: '15', name: 'OVER8', what: 'Sobreamostragem: 0 = por 16, 1 = por 8' },
  { bits: '13', name: 'UE', what: 'Liga a USART' },
  { bits: '12', name: 'M', what: 'Tamanho da palavra: 0 = 8 bits, 1 = 9 bits' },
  { bits: '10', name: 'PCE', what: 'Liga a paridade' },
  { bits: '7', name: 'TXEIE', what: 'Interrupção quando o registrador de envio esvazia' },
  { bits: '5', name: 'RXNEIE', what: 'Interrupção quando chega um byte' },
  { bits: '3', name: 'TE', what: 'Liga o transmissor' },
  { bits: '2', name: 'RE', what: 'Liga o receptor' },
];

export const PINS = [
  { pin: 'PA2', pkg: '16', funcs: 'USART2_TX (AF7), TIM2_CH3 (AF1), ADC1_IN2' },
  { pin: 'PA3', pkg: '17', funcs: 'USART2_RX (AF7), TIM2_CH4 (AF1), ADC1_IN3' },
  { pin: 'PA5', pkg: '21', funcs: 'TIM2_CH1 (AF1), SPI1_SCK (AF5), ADC1_IN5' },
] as const;

export const ERRATA = {
  id: '2.5.1',
  title: 'USART: a flag ORE pode não ser apagada',
  affected: ['A', 'Z'],
  text: 'Nas revisões A e Z do silício, se ORE e RXNE sobem ao mesmo tempo, ler só o USART_SR não apaga a ORE. Contorno: ler USART_SR e em seguida USART_DR. Corrigido na revisão 1.',
};

/** BRR for oversampling by 16: mantissa in bits 15:4, fraction in bits 3:0. */
export function brr(
  fck: number,
  baud: number,
): { value: number; mantissa: number; fraction: number; actual: number; errorPct: number } {
  const div = fck / (16 * baud);
  let mantissa = Math.floor(div);
  let fraction = Math.round((div - mantissa) * 16);
  if (fraction === 16) {
    mantissa += 1;
    fraction = 0;
  }
  const value = (mantissa << 4) | fraction;
  const actual = fck / (16 * (mantissa + fraction / 16));
  return { value, mantissa, fraction, actual, errorPct: ((actual - baud) / baud) * 100 };
}

export type TaskId = 'endereco' | 'cr1' | 'brr' | 'errata';

export interface Task {
  id: TaskId;
  prompt: string;
  doc: 'datasheet' | 'manual' | 'errata';
  kind: 'hex' | 'choice';
  answer: number;
  options?: readonly string[];
  hint: string;
  explain: string;
}

export const TASKS: readonly Task[] = [
  {
    id: 'endereco',
    prompt: 'Em que endereço fica o USART_CR1 da USART2?',
    doc: 'manual',
    kind: 'hex',
    answer: USART2_BASE + 0x0c,
    hint: 'Endereço = base do periférico + offset do registrador. A base da USART2 está no mapa de memória do manual.',
    explain: '0x4000_4400 + 0x0C = 0x4000_440C.',
  },
  {
    id: 'cr1',
    prompt:
      'Que valor escrever no USART_CR1 para ligar a USART, o transmissor e o receptor, com 8 bits e sem paridade?',
    doc: 'manual',
    kind: 'hex',
    answer: (1 << 13) | (1 << 3) | (1 << 2),
    hint: 'UE é o bit 13, TE o bit 3 e RE o bit 2. M e PCE ficam em 0.',
    explain: '(1 << 13) | (1 << 3) | (1 << 2) = 0x2000 + 0x8 + 0x4 = 0x200C.',
  },
  {
    id: 'brr',
    prompt: 'O clock da USART2 é 16 MHz. Que valor vai no USART_BRR para 115.200 bit/s?',
    doc: 'manual',
    kind: 'hex',
    answer: brr(FCK, 115_200).value,
    hint: 'USARTDIV = 16.000.000 / (16 × 115.200) = 8,68. A parte inteira vai nos bits 15:4; a fração vezes 16, arredondada, nos bits 3:0.',
    explain:
      'Mantissa 8 e fração 0,68 × 16 = 10,9, que arredonda para 11 (0xB). BRR = (8 << 4) | 11 = 0x8B. A taxa real fica em 115.108 bit/s, 0,08 % abaixo: dentro da tolerância da serial.',
  },
  {
    id: 'errata',
    prompt:
      'O chip da sua placa tem a marcação de revisão "Z". Seu código apaga a ORE lendo só o USART_SR. O que fazer?',
    doc: 'errata',
    kind: 'choice',
    answer: 1,
    options: [
      'Nada: a revisão Z já está corrigida',
      'Ler o USART_SR e depois o USART_DR, como diz o contorno da errata',
      'Trocar de periférico, porque a USART2 não funciona nessa revisão',
    ],
    hint: 'A errata lista as revisões afetadas e dá um contorno.',
    explain:
      'A revisão Z está na lista das afetadas. O contorno é barato: uma leitura a mais do DR. É por isso que se lê a errata antes de culpar o próprio código.',
  },
];

export function parseHex(text: string): number | null {
  const t = text.trim().replace(/[_\s.]/g, '');
  if (/^0x[0-9a-f]{1,8}$/i.test(t)) return parseInt(t.slice(2), 16) >>> 0;
  if (/^[0-9]{1,10}$/.test(t)) return Number(t) >>> 0;
  if (/^[0-9a-f]{1,8}$/i.test(t)) return parseInt(t, 16) >>> 0;
  return null;
}

export function checkTask(task: Task, answer: string | number): boolean {
  if (task.kind === 'choice') return answer === task.answer;
  const n = typeof answer === 'number' ? answer : parseHex(answer);
  return n === task.answer;
}
