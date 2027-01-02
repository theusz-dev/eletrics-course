/**
 * Lesson 39.2: the 3,3 V rail of an ESP32 board when the Wi-Fi transmits.
 *
 * Simplified, deterministic model (1 µs steps):
 * - The USB port gives 4,9 V; the cable drops R·I before the board.
 * - The LDO holds 3,3 V while its input stays 1,1 V above it (dropout of a
 *   common 1 A LDO at this current, typical), otherwise it follows Vin − 1,1.
 * - The regulator (and the cable inductance) cannot follow a current step at
 *   once: its current catches up with a first-order lag τ. Meanwhile the
 *   capacitor at the chip supplies the difference and its voltage sags by
 *   about ΔI·τ/C. A small restoring term, tuned for critical damping, brings
 *   the rail back to the set point.
 * - Below the brown-out level (2,43 V, the ESP32 default, typical) the chip
 *   resets: its current drops to almost nothing for the reset time.
 */

export type Cabo = 'curto' | 'longo';

export interface Caminho {
  /** Cable and connector resistance, round trip (Ω). */
  r: number;
  /** Time the supply path takes to follow a current step (s). */
  tau: number;
  label: string;
}

export const CABOS: Record<Cabo, Caminho> = {
  curto: { r: 0.3, tau: 10e-6, label: 'Cabo curto e grosso (30 cm)' },
  longo: { r: 1.5, tau: 60e-6, label: 'Cabo longo e fino (2 m, conector gasto)' },
};

export const CAPACITORES = [10, 100, 470] as const;
export type Capacitor = (typeof CAPACITORES)[number];

export const V_USB = 4.9;
export const V_SET = 3.3;
export const DROPOUT = 1.1;
export const BROWNOUT = 2.43;
/** Chip current while idle and while the radio transmits (typical, A). */
export const I_BASE = 0.04;
export const I_TX = 0.35;
export const TX_START = 200e-6;
export const TX_END = 700e-6;
export const WINDOW = 1e-3;
const DT = 1e-6;
/** Time the chip stays in reset after a brown-out (s). */
const RESET_TIME = 400e-6;

export interface Amostra {
  t: number;
  v: number;
  i: number;
}

export interface Resultado {
  pontos: Amostra[];
  vMin: number;
  /** Time of the first brown-out, or null. */
  brownout: number | null;
  /** Voltage sag predicted by ΔI·τ/C (V). */
  quedaEstimada: number;
}

export function simular(cabo: Cabo, capUF: Capacitor): Resultado {
  const { r, tau } = CABOS[cabo];
  const c = capUF * 1e-6;
  const g = c / (4 * tau);
  let v = V_SET;
  let iReg = I_BASE;
  let vMin = v;
  let brownout: number | null = null;
  let resetUntil = -1;
  const pontos: Amostra[] = [];
  const steps = Math.round(WINDOW / DT);
  for (let k = 0; k <= steps; k++) {
    const t = k * DT;
    const emReset = t < resetUntil;
    const tx = !emReset && brownout === null && t >= TX_START && t < TX_END;
    const iLoad = emReset ? 0.002 : tx ? I_TX : I_BASE;
    const vIn = V_USB - r * iReg;
    const alvo = Math.min(V_SET, vIn - DROPOUT);
    const iAlvo = iLoad + g * (alvo - v);
    iReg += ((iAlvo - iReg) * DT) / tau;
    if (iReg < 0) iReg = 0;
    v += ((iReg - iLoad) * DT) / c;
    if (v < vMin) vMin = v;
    if (brownout === null && v < BROWNOUT) {
      brownout = t;
      resetUntil = t + RESET_TIME;
    }
    if (k % 4 === 0) pontos.push({ t, v, i: iLoad });
  }
  return { pontos, vMin, brownout, quedaEstimada: ((I_TX - I_BASE) * tau) / c };
}

/** What the serial port shows after the run. */
export function logSerial(r: Resultado): string[] {
  if (r.brownout === null)
    return ['I (1520) wifi: connected', 'I (1533) app: enviando leitura... ok'];
  return [
    'I (1520) wifi: connected',
    '',
    '!Brownout detector was triggered',
    '',
    'ets Jun  8 2016 00:22:57',
    '',
    'rst:0xf (BROWNOUT_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)',
    '(a placa reinicia, liga o Wi-Fi de novo e cai outra vez)',
  ];
}
