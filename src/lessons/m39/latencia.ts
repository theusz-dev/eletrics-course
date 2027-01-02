/**
 * Lesson 39.5: measuring an interrupt with a debug pin.
 *
 * The button edge arrives at t = 0. The Cortex-M3/M4 takes 12 cycles to
 * enter the handler (no wait states, nothing else running); the first lines
 * of the handler set the debug pin through the set/reset register, about 6
 * cycles more. The handler then does its work and clears the pin.
 * Something else can delay the entry: a handler of higher priority that is
 * running, or a critical section with interrupts disabled. Each capture gets
 * a fixed pseudo-random phase, so the jitter is reproducible.
 */

export type Clock = 16 | 64;
export type Cenario = 'sozinha' | 'prioridade' | 'critica';
export type Corpo = 'flag' | 'printf';

export const CICLOS_ENTRADA = 12;
export const CICLOS_PINO = 6;
/** Cycles of a short handler: read the status, clear the flag, set a variable. */
export const CICLOS_FLAG = 40;
/** The other, higher priority handler (s). */
export const OUTRA_ISR = 20e-6;
export const PROB_OUTRA = 0.3;
/** Critical section with interrupts disabled (s). */
export const SECAO_CRITICA = 40e-6;
export const PROB_CRITICA = 0.5;
/** printf of 20 characters at 115.200 bit/s, waiting for the UART. */
export const PRINTF = (20 * 10) / 115_200;

export const CAPTURAS = 20;

export function fase(k: number): number {
  const x = 0.37 + k * 0.6180339887;
  return x - Math.floor(x);
}

export interface Captura {
  latencia: number;
  duracao: number;
}

export function captura(clock: Clock, cenario: Cenario, corpo: Corpo, k: number): Captura {
  const ciclo = 1 / (clock * 1e6);
  let espera = 0;
  const r = fase(k);
  if (cenario === 'prioridade' && r < PROB_OUTRA) espera = (r / PROB_OUTRA) * OUTRA_ISR;
  if (cenario === 'critica' && r < PROB_CRITICA) espera = (r / PROB_CRITICA) * SECAO_CRITICA;
  const latencia = espera + (CICLOS_ENTRADA + CICLOS_PINO) * ciclo;
  const duracao = corpo === 'flag' ? (CICLOS_FLAG + CICLOS_PINO) * ciclo : PRINTF;
  return { latencia, duracao };
}

export function capturas(clock: Clock, cenario: Cenario, corpo: Corpo, n = CAPTURAS): Captura[] {
  return Array.from({ length: n }, (_, k) => captura(clock, cenario, corpo, k));
}

export function resumo(cs: readonly Captura[]) {
  const l = cs.map((c) => c.latencia);
  const min = Math.min(...l);
  const max = Math.max(...l);
  return { min, max, jitter: max - min };
}

type Pt = readonly [number, number];

/** Button signal (CH1): 0 V before the edge, 3,3 V after. */
export function sinalBotao(t0: number, t1: number): Pt[] {
  return [
    [t0, 0],
    [0, 0],
    [0.1e-6, 3.3],
    [t1, 3.3],
  ];
}

/** Debug pin (CH2) for one capture. */
export function pinoDepuracao(c: Captura, t0: number, t1: number): Pt[] {
  const a = c.latencia;
  const b = c.latencia + c.duracao;
  const pts: Pt[] = [
    [t0, 0],
    [a, 0],
    [a + 0.02e-6, 3.3],
  ];
  if (b < t1) pts.push([b, 3.3], [b + 0.02e-6, 0], [t1, 0]);
  else pts.push([t1, 3.3]);
  return pts;
}

export type Terra = 'mola' | 'jacare';

/**
 * A fast GPIO edge (about 4 ns) seen with a ×10 probe. A 15 cm ground lead
 * (about 150 nH) with the probe capacitance (about 12 pF) rings near
 * 1/(2π√(LC)) ≈ 118 MHz; the short spring moves the ring above the
 * bandwidth of a 100 MHz scope, so it almost disappears.
 */
export function fRingue(terra: Terra): number {
  const l = terra === 'jacare' ? 150e-9 : 10e-9;
  const c = 12e-12;
  return 1 / (2 * Math.PI * Math.sqrt(l * c));
}

export function borda(terra: Terra): Pt[] {
  const pts: Pt[] = [];
  const f = fRingue(terra);
  const amp = terra === 'jacare' ? 1.1 : 0.08;
  const tau = terra === 'jacare' ? 18e-9 : 3e-9;
  const rise = 4e-9;
  for (let t = -20e-9; t <= 80e-9; t += 0.25e-9) {
    let v: number;
    if (t < 0) v = 0;
    else if (t < rise) v = (3.3 * t) / rise;
    else v = 3.3 + amp * Math.exp(-(t - rise) / tau) * Math.sin(2 * Math.PI * f * (t - rise));
    pts.push([t, v]);
  }
  return pts;
}

export function picoDaBorda(terra: Terra): number {
  return Math.max(...borda(terra).map((p) => p[1]));
}
