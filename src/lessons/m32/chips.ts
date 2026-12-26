/**
 * Lesson 32.1: does a model fit the chip? Typical figures for four classes
 * of board and four classic TinyML tasks. Memory in kB, work in millions of
 * multiply-accumulates (MAC) per inference. `macPerCycle` is how many MACs
 * the core finishes per clock cycle with an optimized int8 library: an 8-bit
 * core needs many instructions per MAC, a Cortex-M4 has DSP instructions, an
 * ESP32-S3 has vector instructions. Ballpark values, as the lesson says.
 */

export interface Board {
  id: string;
  label: string;
  /** RAM free for the model after the rest of the program (kB). */
  ramKb: number;
  /** Flash free for the model (kB). */
  flashKb: number;
  mhz: number;
  macPerCycle: number;
}

export const BOARDS: Board[] = [
  {
    id: 'avr',
    label: 'Placa de 8 bits (estilo Uno)',
    ramKb: 1.5,
    flashKb: 24,
    mhz: 16,
    macPerCycle: 0.02,
  },
  {
    id: 'm4',
    label: 'Placa ARM Cortex-M4, 80 MHz',
    ramKb: 200,
    flashKb: 900,
    mhz: 80,
    macPerCycle: 0.5,
  },
  { id: 'esp32', label: 'ESP32 comum', ramKb: 250, flashKb: 3000, mhz: 240, macPerCycle: 0.12 },
  {
    id: 'esp32s3',
    label: 'ESP32-S3 com PSRAM',
    ramKb: 8000,
    flashKb: 7000,
    mhz: 240,
    macPerCycle: 1,
  },
];

export interface Task {
  id: string;
  label: string;
  /** What the model reads. */
  input: string;
  /** Working memory of the model (the tensor arena), kB. */
  ramKb: number;
  /** Weights in flash, int8, kB. */
  flashKb: number;
  /** Millions of multiply-accumulates per inference. */
  mmac: number;
  /** Inferences per second the task needs. */
  rate: number;
}

export const TASKS: Task[] = [
  {
    id: 'anomalia',
    label: 'Vibração anormal de um motor',
    input: '64 números por segundo de um acelerômetro',
    ramKb: 1,
    flashKb: 6,
    mmac: 0.05,
    rate: 1,
  },
  {
    id: 'gesto',
    label: 'Gestos com a mão',
    input: '2 s de acelerômetro em 3 eixos, 100 vezes por segundo',
    ramKb: 6,
    flashKb: 25,
    mmac: 0.2,
    rate: 10,
  },
  {
    id: 'palavra',
    label: 'Palavra de comando ("liga")',
    input: '1 s de áudio, 16.000 amostras, resumido em 49 × 40 números',
    ramKb: 25,
    flashKb: 60,
    mmac: 3,
    rate: 4,
  },
  {
    id: 'pessoa',
    label: 'Tem uma pessoa na imagem?',
    input: 'Foto de 96 × 96 pixels em tons de cinza',
    ramKb: 100,
    flashKb: 300,
    mmac: 7,
    rate: 1,
  },
];

export type Fit = 'cabe' | 'lento' | 'ram' | 'flash';

export interface FitResult {
  fit: Fit;
  /** Time of one inference (s). */
  time: number;
  /** Fraction of the board's free RAM and flash the model takes. */
  ramUse: number;
  flashUse: number;
  /** Fraction of the processor's time spent on inference. */
  cpuUse: number;
}

export const inferenceTime = (board: Board, task: Task) =>
  (task.mmac * 1e6) / (board.mhz * 1e6 * board.macPerCycle);

export function fits(board: Board, task: Task): FitResult {
  const time = inferenceTime(board, task);
  const ramUse = task.ramKb / board.ramKb;
  const flashUse = task.flashKb / board.flashKb;
  const cpuUse = time * task.rate;
  const fit: Fit = flashUse > 1 ? 'flash' : ramUse > 1 ? 'ram' : cpuUse > 1 ? 'lento' : 'cabe';
  return { fit, time, ramUse, flashUse, cpuUse };
}

export const findBoard = (id: string) => BOARDS.find((b) => b.id === id)!;
export const findTask = (id: string) => TASKS.find((t) => t.id === id)!;
