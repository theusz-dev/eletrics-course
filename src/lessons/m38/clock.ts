/**
 * Lesson 38.4: the clock tree of the study board, modeled on the common
 * Cortex-M4 parts (16 MHz internal oscillator, 8 MHz crystal, one PLL, AHB
 * and two APB buses). Limits are the usual ones for a 168 MHz part at 3,3 V.
 */

export type Source = 'hsi' | 'hse';
export type SysSource = 'hsi' | 'hse' | 'pll';

export interface ClockConfig {
  pllSource: Source;
  sys: SysSource;
  m: number;
  n: number;
  p: 2 | 4 | 6 | 8;
  ahb: number;
  apb1: number;
  apb2: number;
}

export const HSI = 16e6;
export const HSE = 8e6;

export const LIMITS = {
  vcoInMin: 1e6,
  vcoInMax: 2e6,
  vcoOutMin: 100e6,
  vcoOutMax: 432e6,
  sysMax: 168e6,
  apb1Max: 42e6,
  apb2Max: 84e6,
};

export const AHB_DIVS = [1, 2, 4, 8, 16, 64, 128, 256, 512] as const;
export const APB_DIVS = [1, 2, 4, 8, 16] as const;

export const DEFAULT_CLOCK: ClockConfig = {
  pllSource: 'hsi',
  sys: 'hsi',
  m: 16,
  n: 336,
  p: 4,
  ahb: 1,
  apb1: 1,
  apb2: 1,
};

/** The usual target: 168 MHz from the 8 MHz crystal. */
export const MAX_CLOCK: ClockConfig = {
  pllSource: 'hse',
  sys: 'pll',
  m: 4,
  n: 168,
  p: 2,
  ahb: 1,
  apb1: 4,
  apb2: 2,
};

export interface Warning {
  id: string;
  text: string;
  severity: 'erro' | 'aviso';
}

export interface ClockResult {
  vcoIn: number;
  vcoOut: number;
  pll: number;
  sysclk: number;
  hclk: number;
  pclk1: number;
  pclk2: number;
  /** Timers on an APB bus run at twice the bus clock when the divider is not 1. */
  tim1: number;
  tim2: number;
  waitStates: number;
  warnings: Warning[];
}

export function computeClock(c: ClockConfig): ClockResult {
  const src = c.pllSource === 'hse' ? HSE : HSI;
  const vcoIn = src / c.m;
  const vcoOut = vcoIn * c.n;
  const pll = vcoOut / c.p;
  const sysclk = c.sys === 'pll' ? pll : c.sys === 'hse' ? HSE : HSI;
  const hclk = sysclk / c.ahb;
  const pclk1 = hclk / c.apb1;
  const pclk2 = hclk / c.apb2;
  const waitStates = Math.max(0, Math.ceil(hclk / 30e6) - 1);
  const warnings: Warning[] = [];
  if (c.sys === 'pll') {
    if (vcoIn < LIMITS.vcoInMin || vcoIn > LIMITS.vcoInMax)
      warnings.push({
        id: 'vco-in',
        severity: 'erro',
        text: `A entrada do PLL está em ${mhz(vcoIn)}; o manual pede entre 1 e 2 MHz. Ajuste o divisor M.`,
      });
    if (vcoOut < LIMITS.vcoOutMin || vcoOut > LIMITS.vcoOutMax)
      warnings.push({
        id: 'vco-out',
        severity: 'erro',
        text: `O VCO do PLL está em ${mhz(vcoOut)}; ele só trava entre 100 e 432 MHz. Ajuste o multiplicador N.`,
      });
  }
  if (sysclk > LIMITS.sysMax)
    warnings.push({
      id: 'sys',
      severity: 'erro',
      text: `SYSCLK de ${mhz(sysclk)} passa do máximo de 168 MHz. O chip pode até rodar na bancada e falhar quente, ou só em alguns exemplares.`,
    });
  if (pclk1 > LIMITS.apb1Max)
    warnings.push({
      id: 'apb1',
      severity: 'erro',
      text: `O barramento APB1 está em ${mhz(pclk1)}; o máximo é 42 MHz. Aumente o divisor do APB1.`,
    });
  if (pclk2 > LIMITS.apb2Max)
    warnings.push({
      id: 'apb2',
      severity: 'erro',
      text: `O barramento APB2 está em ${mhz(pclk2)}; o máximo é 84 MHz. Aumente o divisor do APB2.`,
    });
  if (c.sys === 'pll' && c.pllSource === 'hsi')
    warnings.push({
      id: 'hsi',
      severity: 'aviso',
      text: 'O oscilador interno varia cerca de 1 % com a temperatura. Serve para muita coisa, mas USB e CAN pedem cristal.',
    });
  return {
    vcoIn,
    vcoOut,
    pll,
    sysclk,
    hclk,
    pclk1,
    pclk2,
    tim1: c.apb1 === 1 ? pclk1 : 2 * pclk1,
    tim2: c.apb2 === 1 ? pclk2 : 2 * pclk2,
    waitStates,
    warnings,
  };
}

export function mhz(hz: number): string {
  const v = hz / 1e6;
  const s = Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return `${s.replace('.', ',')} MHz`;
}

export function clockOk(r: ClockResult): boolean {
  return !r.warnings.some((w) => w.severity === 'erro');
}
