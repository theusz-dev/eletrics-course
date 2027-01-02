/**
 * Lesson 48.8: the sensor driver of the workshop in C++, with four design
 * choices. Every one of the 24 combinations was compiled (see medidas.ts);
 * the budget is the same firmware written in C, with snprintf for the log.
 * iostream does not link with newlib-nano, so those rows use full newlib.
 */
import { deSize, type Tamanho } from './medidas';

export type Interface = 'virtual' | 'template';
export type Erros = 'excecao' | 'expected';
export type Log = 'nenhum' | 'snprintf' | 'iostream';
export type Historico = 'vector' | 'array';

export interface Escolhas {
  interface: Interface;
  erros: Erros;
  log: Log;
  historico: Historico;
}

const I = { virtual: 0, template: 1 } as const;
const E = { excecao: 0, expected: 1 } as const;
const L = { nenhum: 0, snprintf: 1, iostream: 2 } as const;
const H = { vector: 0, array: 1 } as const;

/** arm-none-eabi-size: text, data, bss, keyed i{I}-e{E}-l{L}-h{H}. */
const MEDIDO: Record<string, readonly [number, number, number]> = {
  'i0-e0-l0-h0': [13653, 116, 820],
  'i0-e0-l0-h1': [13041, 112, 612],
  'i0-e0-l1-h0': [16337, 116, 820],
  'i0-e0-l1-h1': [15977, 112, 612],
  'i0-e0-l2-h0': [294060, 2016, 6596],
  'i0-e0-l2-h1': [293840, 2016, 6652],
  'i0-e1-l0-h0': [3568, 100, 788],
  'i0-e1-l0-h1': [1244, 16, 564],
  'i0-e1-l1-h0': [6257, 100, 788],
  'i0-e1-l1-h1': [5125, 96, 580],
  'i0-e1-l2-h0': [294028, 2016, 6596],
  'i0-e1-l2-h1': [293756, 2016, 6652],
  'i1-e0-l0-h0': [13589, 112, 816],
  'i1-e0-l0-h1': [13009, 104, 608],
  'i1-e0-l1-h0': [16305, 112, 816],
  'i1-e0-l1-h1': [15945, 104, 608],
  'i1-e0-l2-h0': [293992, 2016, 6588],
  'i1-e0-l2-h1': [293780, 2012, 6652],
  'i1-e1-l0-h0': [3496, 96, 784],
  'i1-e1-l0-h1': [1172, 8, 560],
  'i1-e1-l1-h0': [6181, 96, 784],
  'i1-e1-l1-h1': [5049, 88, 576],
  'i1-e1-l2-h0': [293956, 2016, 6588],
  'i1-e1-l2-h1': [293684, 2012, 6652],
};

/** The same firmware in C: without log and with snprintf. */
export const ORCAMENTO_C: Record<'nenhum' | 'snprintf', Tamanho> = {
  nenhum: deSize(1192, 8, 560),
  snprintf: deSize(5065, 88, 576),
};

export function chave(e: Escolhas): string {
  return `i${I[e.interface]}-e${E[e.erros]}-l${L[e.log]}-h${H[e.historico]}`;
}

export function medir(e: Escolhas): Tamanho {
  const m = MEDIDO[chave(e)];
  if (!m) throw new Error(`sem medida para ${chave(e)}`);
  return deSize(m[0], m[1], m[2]);
}

/** The C budget to compare with: the C build with the same kind of log. */
export function orcamento(e: Escolhas): Tamanho {
  return ORCAMENTO_C[e.log === 'nenhum' ? 'nenhum' : 'snprintf'];
}

export type Veredito = 'dentro' | 'acima';

export function veredito(e: Escolhas): Veredito {
  const m = medir(e);
  const o = orcamento(e);
  return m.flash <= o.flash && m.ram <= o.ram ? 'dentro' : 'acima';
}

export const INICIAL: Escolhas = {
  interface: 'virtual',
  erros: 'excecao',
  log: 'snprintf',
  historico: 'vector',
};

export const OPCOES = {
  interface: [
    { id: 'virtual', nome: 'Interface virtual' },
    { id: 'template', nome: 'Template (polimorfismo estático)' },
  ],
  erros: [
    { id: 'excecao', nome: 'Exceções (throw)' },
    { id: 'expected', nome: 'std::expected, com -fno-exceptions' },
  ],
  log: [
    { id: 'nenhum', nome: 'Sem log' },
    { id: 'snprintf', nome: 'snprintf num buffer' },
    { id: 'iostream', nome: 'std::cout' },
  ],
  historico: [
    { id: 'vector', nome: 'std::vector (heap)' },
    { id: 'array', nome: 'std::array de 16' },
  ],
} as const;

/** One line of advice for the biggest cost in the current choice. */
export function maiorCusto(e: Escolhas): string {
  if (e.log === 'iostream')
    return 'std::cout sozinho passa de 280 kB e nem liga com a newlib-nano. Troque por snprintf.';
  if (e.erros === 'excecao')
    return 'O throw traz o desenrolador da pilha: cerca de 10 kB. Troque por std::expected e compile com -fno-exceptions.';
  if (e.historico === 'vector')
    return 'O std::vector traz o malloc e o heap: mais de 1 kB de flash e 200 bytes de RAM. Troque por std::array.';
  if (e.interface === 'virtual')
    return 'A vtable e a chamada indireta custam pouco, mas custam. Com template, o compilador encaixa o barramento no driver.';
  return 'Nada a cortar: o C++ ficou menor que o C.';
}
