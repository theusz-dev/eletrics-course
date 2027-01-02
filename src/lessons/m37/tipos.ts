/**
 * Lesson 37.2: what happens to a result when it is stored in a fixed-width
 * variable, and the classic traps (millis wrap, signed/unsigned compare,
 * fixed-point temperature). Built on ../embarcados/bits.
 */
import { intType, overflows, range, wrap, type IntType } from '../embarcados/bits';

export type Op = '+' | '-' | '*';

export interface Outcome {
  /** The true mathematical result. */
  exact: number;
  /** What the variable holds afterwards. */
  stored: number;
  overflow: boolean;
  type: IntType;
}

export function compute(a: number, op: Op, b: number, typeName: string): Outcome {
  const type = intType(typeName);
  const exact = op === '+' ? a + b : op === '-' ? a - b : a * b;
  return { exact, stored: wrap(exact, type), overflow: overflows(exact, type), type };
}

/** How long a millisecond counter of `bits` bits takes to wrap, in seconds. */
export function wrapSeconds(bits: 16 | 32, tickMs = 1): number {
  return (range({ bits, signed: false }).max + 1) * (tickMs / 1000);
}

/**
 * `-1 < 1u` in C: the int is converted to unsigned before comparing, so -1
 * becomes 4.294.967.295 and the comparison is false.
 */
export function signedUnsignedLess(a: number, bUnsigned: number): boolean {
  return wrap(a, { bits: 32, signed: false }) < bUnsigned;
}

/** Temperature in hundredths of a degree from a sensor reading (fixed point, Q-free). */
export function centiCelsius(raw12: number): number {
  // A typical 12-bit sensor: 0,0625 °C per step, so raw * 625 / 100 hundredths.
  return Math.trunc((raw12 * 625) / 100);
}

export interface Preset {
  id: string;
  label: string;
  a: number;
  op: Op;
  b: number;
  type: string;
  note: string;
}

export const PRESETS: Preset[] = [
  {
    id: 'u8',
    label: '200 + 100 num uint8_t',
    a: 200,
    op: '+',
    b: 100,
    type: 'uint8_t',
    note: 'Um uint8_t vai até 255. 300 não cabe: sobra 300 − 256 = 44.',
  },
  {
    id: 'i8',
    label: '127 + 1 num int8_t',
    a: 127,
    op: '+',
    b: 1,
    type: 'int8_t',
    note: 'O maior int8_t é 127. Somar 1 vira −128. Com sinal, o C chama isso de comportamento indefinido.',
  },
  {
    id: 'u16',
    label: '0 − 1 num uint16_t',
    a: 0,
    op: '-',
    b: 1,
    type: 'uint16_t',
    note: 'Sem sinal não existe −1: o resultado dá a volta para 65.535, o maior valor.',
  },
  {
    id: 'adc',
    label: 'Leitura do ADC × 3.300 num uint16_t',
    a: 4095,
    op: '*',
    b: 3300,
    type: 'uint16_t',
    note: 'Converter 4.095 (ADC de 12 bits) para milivolts multiplicando por 3.300 dá 13.513.500, que não cabe em 16 bits. Faça a conta em uint32_t.',
  },
  {
    id: 'adc32',
    label: 'A mesma conta num uint32_t',
    a: 4095,
    op: '*',
    b: 3300,
    type: 'uint32_t',
    note: 'Em 32 bits cabe. Depois divida por 4.095 para ter os milivolts: 3.300.',
  },
];
