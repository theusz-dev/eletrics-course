/**
 * Lesson 53.2: the ASIL of ISO 26262 from severity (S), exposure (E) and
 * controllability (C). The table of ISO 26262-3 is equivalent to a sum:
 * S3 + E4 + C3 = 10 gives ASIL D, 9 gives C, 8 gives B, 7 gives A, and
 * anything lower (or any class 0) is QM, quality management only.
 */

export type Asil = 'QM' | 'A' | 'B' | 'C' | 'D';

export function asil(s: number, e: number, c: number): Asil {
  if (s <= 0 || e <= 0 || c <= 0) return 'QM';
  const soma = s + e + c;
  if (soma >= 10) return 'D';
  if (soma === 9) return 'C';
  if (soma === 8) return 'B';
  if (soma === 7) return 'A';
  return 'QM';
}

export const SEVERIDADE = [
  { v: 0, texto: 'S0: nenhum ferimento' },
  { v: 1, texto: 'S1: ferimentos leves ou moderados' },
  { v: 2, texto: 'S2: ferimentos graves, sobrevivência provável' },
  { v: 3, texto: 'S3: ferimentos fatais ou com sobrevivência incerta' },
];

export const EXPOSICAO = [
  { v: 0, texto: 'E0: situação praticamente impossível' },
  { v: 1, texto: 'E1: muito rara' },
  { v: 2, texto: 'E2: rara (algumas vezes por ano)' },
  { v: 3, texto: 'E3: frequente (uma vez por mês ou mais)' },
  { v: 4, texto: 'E4: quase sempre (em quase toda viagem)' },
];

export const CONTROLABILIDADE = [
  { v: 0, texto: 'C0: controlável em geral' },
  { v: 1, texto: 'C1: facilmente controlável' },
  { v: 2, texto: 'C2: controlável pela maioria' },
  { v: 3, texto: 'C3: difícil ou impossível de controlar' },
];

export interface Perigo {
  id: string;
  funcao: string;
  perigo: string;
  /** A reasonable classification, as a reference; not an official table. */
  s: number;
  e: number;
  c: number;
  porque: string;
}

export const PERIGOS: Perigo[] = [
  {
    id: 'direcao',
    funcao: 'Direção elétrica',
    perigo: 'O motor da direção gira o volante sozinho em alta velocidade',
    s: 3,
    e: 4,
    c: 3,
    porque:
      'Em estrada, uma virada inesperada pode matar (S3); dirigir é quase todo o tempo de uso (E4); poucos motoristas corrigem a tempo um volante que puxa com força (C3).',
  },
  {
    id: 'airbag',
    funcao: 'Airbag',
    perigo: 'O airbag do motorista dispara sem batida, em movimento',
    s: 3,
    e: 4,
    c: 3,
    porque:
      'O disparo atinge o motorista com força e o cega por um instante (S3), em qualquer viagem (E4), sem chance de reação (C3). O disparo indevido costuma ser o perigo mais grave do airbag.',
  },
  {
    id: 'freio',
    funcao: 'Luz de freio',
    perigo: 'As luzes de freio não acendem ao frear',
    s: 2,
    e: 4,
    c: 2,
    porque:
      'Pode causar uma batida traseira com feridos graves (S2); frear acontece em quase toda viagem (E4); o motorista de trás muitas vezes percebe a desaceleração e freia também (C2).',
  },
  {
    id: 'vidro',
    funcao: 'Vidro elétrico',
    perigo: 'O antiesmagamento falha e o vidro fecha sobre a mão de uma criança',
    s: 1,
    e: 3,
    c: 3,
    porque:
      'Machuca, mas raramente de forma grave (S1); o vidro é usado com frequência, não o tempo todo (E3); uma criança presa não consegue reagir (C3).',
  },
  {
    id: 'radio',
    funcao: 'Multimídia',
    perigo: 'O rádio trava e não muda de estação',
    s: 0,
    e: 4,
    c: 1,
    porque:
      'Irrita, mas não fere ninguém (S0). Com S0 a função fica fora da segurança funcional: QM, só a gestão de qualidade normal.',
  },
];

/** IEC 61508: the target probability of a dangerous failure per hour, continuous mode. */
export const SIL_PFH = [
  { sil: 1, de: 1e-6, ate: 1e-5 },
  { sil: 2, de: 1e-7, ate: 1e-6 },
  { sil: 3, de: 1e-8, ate: 1e-7 },
  { sil: 4, de: 1e-9, ate: 1e-8 },
];
