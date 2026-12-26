/**
 * Lesson 35.1: from the wafer to the atom. Typical sizes of a recent
 * (2024–2025) leading-edge logic chip and everyday objects of the same size.
 * All sizes in metres; they are typical values, quoted as such in the text.
 */

export interface ScaleLevel {
  id: string;
  label: string;
  /** Typical size (m). */
  size: number;
  /** What it is, one sentence. */
  text: string;
  /** Something of the same order of size. */
  compare: string;
}

export const LEVELS: ScaleLevel[] = [
  {
    id: 'wafer',
    label: 'Wafer',
    size: 0.3,
    text: 'Um disco de silício de 300 mm, com centenas de chips iguais lado a lado.',
    compare: 'uma pizza grande',
  },
  {
    id: 'chip',
    label: 'Chip',
    size: 0.012,
    text: 'Um processador de celular ou de computador: cerca de 1 cm de lado.',
    compare: 'uma unha',
  },
  {
    id: 'nucleo',
    label: 'Núcleo',
    size: 2e-3,
    text: 'Um núcleo do processador, com a sua memória cache, ocupa poucos milímetros.',
    compare: 'um grão de arroz cortado ao meio',
  },
  {
    id: 'bloco',
    label: 'Bloco lógico',
    size: 20e-6,
    text: 'Um somador de 32 bits feito de algumas centenas de portas.',
    compare: 'um glóbulo vermelho (7 µm) ou a terça parte de um fio de cabelo',
  },
  {
    id: 'porta',
    label: 'Porta lógica',
    size: 0.2e-6,
    text: 'Uma porta NAND da biblioteca de células: cerca de 0,2 µm de altura.',
    compare: 'um vírus grande',
  },
  {
    id: 'transistor',
    label: 'Transistor',
    size: 50e-9,
    text: 'A distância de uma porta de transistor à próxima: em torno de 50 nm.',
    compare: 'um vírus pequeno',
  },
  {
    id: 'canal',
    label: 'Canal',
    size: 6e-9,
    text: 'A aleta (ou a folha) de silício por onde a corrente passa: 5 nm a 7 nm de espessura.',
    compare: 'a largura de uma fita de DNA (2 nm), três vezes',
  },
  {
    id: 'atomo',
    label: 'Átomos',
    size: 0.235e-9,
    text: 'A distância entre dois átomos vizinhos no cristal de silício: 0,235 nm.',
    compare: 'o próprio átomo: não dá para ir mais longe',
  },
];

/** Typical thickness of a human hair (m). */
export const HAIR = 70e-6;
/** A grain of rice, the size the transistor is blown up to in the lesson (m). */
export const RICE = 5e-3;

/** How many times smaller than a hair (≥ 1), or larger (< 1). */
export const timesSmallerThanHair = (size: number) => HAIR / size;

/** Size of `size` when the transistor pitch is blown up to a grain of rice (m). */
export function blownUp(size: number): number {
  const transistor = LEVELS.find((l) => l.id === 'transistor')!.size;
  return (size * RICE) / transistor;
}

/** Atoms of silicon side by side across `size`. */
export const atomsAcross = (size: number) => size / 0.235e-9;
