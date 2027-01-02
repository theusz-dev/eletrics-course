/**
 * Lesson 50.2: an RS-485 bus with eight devices in a daisy chain. Three
 * questions the firmware engineer has to answer before blaming the code:
 *
 * 1. Idle level (fail-safe): with nobody driving, is A − B above +200 mV?
 *    Bias resistors (pull-up on A, pull-down on B) against the terminations.
 * 2. Reflections: lossless transmission line (lattice diagram) between the
 *    driver at the master and the last device, sampled at mid-bit.
 * 3. Common mode: ground difference between the two ends against the
 *    −7 V to +12 V range of the receivers, with and without isolation.
 *
 * Simplified on purpose: no cable losses, no stubs, terminations lumped at
 * the ends. Pure, tested.
 */

/** Characteristic impedance of a typical RS-485 twisted pair, Ω. */
export const Z0 = 120;
/** Typical propagation delay in a twisted pair (v ≈ 0,66 c), ns per metre. */
export const NS_POR_M = 5;
/** Driver modelled as a Thevenin source: open-circuit differential voltage and resistance. */
export const V_DRIVER = 3;
export const R_DRIVER = 13;
/** Driver edge (10 % to 90 %), ns. Fast transceiver, not slew limited. */
export const T_SUBIDA_NS = 30;
/** Receiver threshold: |A − B| ≥ 200 mV is a defined level. */
export const LIMIAR = 0.2;
/** Receiver common-mode range of the standard, V. */
export const MODO_COMUM_MIN = -7;
export const MODO_COMUM_MAX = 12;
/** Driver output common-mode voltage (about Vcc / 2), V. */
export const V_MODO_COMUM_DRIVER = 2.5;
/** Supply of the bias resistors, V. */
export const V_POLARIZACAO = 5;
/** Devices on the bus, master included. */
export const NOS = 8;
/** Input resistance of one standard unit load, Ω. */
export const R_CARGA_UNITARIA = 12_000;

export type Terminacao = 'nenhuma' | 'uma' | 'duas' | 'todas';
export type Polarizacao = 'nenhuma' | 'fraca' | 'certa';

export const TERMINACOES: { id: Terminacao; label: string }[] = [
  { id: 'nenhuma', label: 'Nenhuma' },
  { id: 'uma', label: 'Só no último aparelho' },
  { id: 'duas', label: 'Nas duas pontas' },
  { id: 'todas', label: 'Em todos os 8 aparelhos' },
];

export const POLARIZACOES: { id: Polarizacao; label: string; ohms: number }[] = [
  { id: 'nenhuma', label: 'Sem polarização', ohms: Infinity },
  { id: 'fraca', label: '10 kΩ (fraca)', ohms: 10_000 },
  { id: 'certa', label: '560 Ω (calculada)', ohms: 560 },
];

export interface Bus {
  terminacao: Terminacao;
  polarizacao: Polarizacao;
  /** Cable length, m. */
  metros: number;
  /** bit/s */
  baud: number;
  /** How many volts the ground of the last device is below the master's. */
  difTerra: number;
  isolado: boolean;
}

export const par = (a: number, b: number) =>
  !Number.isFinite(a) ? b : !Number.isFinite(b) ? a : (a * b) / (a + b);

/** Termination at the master end and at the far end, Ω (Infinity = none). */
export function terminacoes(t: Terminacao): { perto: number; longe: number } {
  switch (t) {
    case 'nenhuma':
      return { perto: Infinity, longe: Infinity };
    case 'uma':
      return { perto: Infinity, longe: Z0 };
    case 'duas':
      return { perto: Z0, longe: Z0 };
    case 'todas':
      // Eight 120 Ω resistors, lumped half at each end: 4 in parallel each.
      return { perto: Z0 / (NOS / 2), longe: Z0 / (NOS / 2) };
  }
}

/** DC load between A and B: terminations in parallel with the unit loads. */
export function cargaAB(t: Terminacao): number {
  const { perto, longe } = terminacoes(t);
  return par(par(perto, longe), R_CARGA_UNITARIA / NOS);
}

/** Differential voltage with nobody driving (A pulled up, B pulled down). */
export function repouso(b: Pick<Bus, 'terminacao' | 'polarizacao'>): number {
  const r = POLARIZACOES.find((p) => p.id === b.polarizacao)!.ohms;
  if (!Number.isFinite(r)) return 0;
  const carga = cargaAB(b.terminacao);
  return (V_POLARIZACAO * carga) / (2 * r + carga);
}

/** Differential voltage the driver sets on the bus, steady state. */
export function amplitude(t: Terminacao): number {
  return (V_DRIVER * cargaAB(t)) / (R_DRIVER + cargaAB(t));
}

/** Reflection coefficient of a resistance at the end of the line. */
export const gama = (r: number) => (!Number.isFinite(r) ? 1 : (r - Z0) / (r + Z0));

/**
 * Normalized step response at the far end (goes to 1), lattice diagram with
 * an exponential edge. `t` and `td` in ns.
 */
export function degrau(t: number, td: number, term: Terminacao): number {
  const { perto, longe } = terminacoes(term);
  const rth = par(R_DRIVER, perto);
  const vth = Number.isFinite(perto) ? perto / (R_DRIVER + perto) : 1;
  const vPlus = (vth * Z0) / (rth + Z0);
  const gf = gama(longe);
  const gs = gama(rth);
  const final = Number.isFinite(longe) ? (vth * longe) / (rth + longe) : vth;
  const tau = T_SUBIDA_NS / 2.2;
  let v = 0;
  let salto = vPlus * (1 + gf);
  for (let k = 0; k < 4000; k++) {
    const tk = (2 * k + 1) * td;
    if (tk > t || Math.abs(salto) < 1e-7) break;
    v += salto * (1 - Math.exp(-(t - tk) / tau));
    salto *= gs * gf;
  }
  return v / final;
}

export interface Onda {
  /** Samples (t in bit times after the edge arrives, v in volts) from −0.25 T to 2 T. */
  pontos: { t: number; v: number }[];
  amostra1: number;
  amostra0: number;
  /** Mid-bit samples read the right bits. */
  amostrasCertas: boolean;
  /**
   * Level changes the receiver sees (±200 mV thresholds, pulses shorter than
   * 1/16 bit ignored, as a UART sampling 16 times per bit does); 2 is right.
   */
  transicoes: number;
  td: number;
}

/**
 * The far end while the master sends bit 1 then bit 0 (after a long 0). Time
 * counts from the moment the first edge reaches the far end (the delay of the
 * cable itself, `td`, is not an error: the receiver syncs on the edge).
 */
export function onda(b: Pick<Bus, 'terminacao' | 'metros' | 'baud'>, n = 450): Onda {
  const T = 1e9 / b.baud;
  const td = b.metros * NS_POR_M;
  const a = amplitude(b.terminacao);
  const at = (tb: number) => {
    const t = td + tb * T;
    return -a + 2 * a * degrau(t, td, b.terminacao) - 2 * a * degrau(t - T, td, b.terminacao);
  };
  const pontos: { t: number; v: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const tb = -0.25 + (2.25 * i) / n;
    pontos.push({ t: tb, v: at(tb) });
  }
  // Level seen by the receiver, with hysteresis, on a fine grid.
  const passo = 1 / 160;
  const niveis: { t: number; nivel: number }[] = [];
  let nivel = -1;
  for (let tb = -0.25; tb <= 2; tb += passo) {
    const v = at(tb);
    if (nivel < 0 && v >= LIMIAR) nivel = 1;
    else if (nivel > 0 && v <= -LIMIAR) nivel = -1;
    const last = niveis[niveis.length - 1];
    if (!last || last.nivel !== nivel) niveis.push({ t: tb, nivel });
  }
  // Drop pulses shorter than 1/16 bit.
  const filtrados: number[] = [];
  for (let i = 0; i < niveis.length; i++) {
    const dur = (niveis[i + 1]?.t ?? 2) - niveis[i]!.t;
    if (dur < 1 / 16 && i + 1 < niveis.length) continue;
    const nv = niveis[i]!.nivel;
    if (filtrados[filtrados.length - 1] !== nv) filtrados.push(nv);
  }
  const amostra1 = at(0.5);
  const amostra0 = at(1.5);
  return {
    pontos,
    amostra1,
    amostra0,
    amostrasCertas: amostra1 >= LIMIAR && amostra0 <= -LIMIAR,
    transicoes: filtrados.length - 1,
    td,
  };
}

/** Common-mode voltage at the last receiver, V. */
export function modoComum(b: Pick<Bus, 'difTerra' | 'isolado'>): number {
  return V_MODO_COMUM_DRIVER + (b.isolado ? 0 : b.difTerra);
}

export type Veredito = 'repouso' | 'reflexao' | 'modo-comum' | 'sobrecarga' | 'limite';

export interface Diagnostico {
  repouso: number;
  amplitude: number;
  onda: Onda;
  modoComum: number;
  problemas: Veredito[];
}

/** Driver needs at least 1,5 V differential into the bus (standard minimum). */
export const AMPLITUDE_MIN = 1.5;

/**
 * Rule of thumb from transceiver application notes: bit rate × length up to
 * about 10⁸ (bit/s)·m. Beyond it, cable losses (not in this model) round the
 * edges too much.
 */
export const LIMITE_PRATICO = 1e8;

export const COMPRIMENTOS = [10, 50, 300, 1200] as const;
export const TAXAS = [9600, 19200, 115200, 1_000_000] as const;

export function diagnosticar(b: Bus): Diagnostico {
  const r = repouso(b);
  const amp = amplitude(b.terminacao);
  const o = onda(b);
  const vcm = modoComum(b);
  const problemas: Veredito[] = [];
  if (r < LIMIAR) problemas.push('repouso');
  if (!o.amostrasCertas || o.transicoes > 2) problemas.push('reflexao');
  if (vcm > MODO_COMUM_MAX || vcm < MODO_COMUM_MIN) problemas.push('modo-comum');
  if (amp < AMPLITUDE_MIN) problemas.push('sobrecarga');
  if (b.metros * b.baud > LIMITE_PRATICO) problemas.push('limite');
  return { repouso: r, amplitude: amp, onda: o, modoComum: vcm, problemas };
}

/** Bias resistor (each of the two) that keeps `alvo` volts idle with the given load. */
export function polarizacaoPara(carga: number, alvo = 0.25): number {
  return ((V_POLARIZACAO / alvo - 1) * carga) / 2;
}
