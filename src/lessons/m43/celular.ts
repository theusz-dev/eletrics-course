/**
 * Lesson 43.9: the current of a cellular IoT modem in each power mode, and
 * what it means for battery life and for how fast a command reaches the
 * device. Typical module figures, for comparison only.
 */

export type Tech = 'nbiot' | 'ltem' | 'cat1';
export type Mode = 'conectado' | 'edrx' | 'psm';

export const TECHS: Record<
  Tech,
  { name: string; reportMas: number; idleMa: number; edrxMa: number; psmUa: number; drxS: number }
> = {
  nbiot: { name: 'NB-IoT', reportMas: 250, idleMa: 0.9, edrxMa: 0.08, psmUa: 4, drxS: 2.56 },
  ltem: { name: 'LTE-M', reportMas: 120, idleMa: 1.0, edrxMa: 0.1, psmUa: 5, drxS: 1.28 },
  cat1: { name: 'LTE Cat-1', reportMas: 300, idleMa: 2.5, edrxMa: 0.3, psmUa: 8, drxS: 1.28 },
};

export const MODES: Record<Mode, string> = {
  conectado: 'Sempre alcançável (ciclo de escuta de 1 a 3 s)',
  edrx: 'eDRX (escuta a cada 81,92 s)',
  psm: 'PSM (o modem dorme até o próximo envio)',
};

export const EDRX_CYCLE_S = 81.92;

export function modemCost(
  tech: Tech,
  mode: Mode,
  reportEveryS: number,
): { avgUa: number; commandDelayS: number } {
  const t = TECHS[tech];
  const idleUa =
    mode === 'conectado' ? t.idleMa * 1000 : mode === 'edrx' ? t.edrxMa * 1000 : t.psmUa;
  const reportUa = (t.reportMas * 1000) / reportEveryS;
  const commandDelayS =
    mode === 'conectado' ? t.drxS : mode === 'edrx' ? EDRX_CYCLE_S : reportEveryS;
  return { avgUa: Math.round((idleUa + reportUa) * 10) / 10, commandDelayS };
}

/** Lithium primary cells lose about 1 % of their capacity per year. */
export function selfDischargeUa(mah: number): number {
  return (mah * 0.01 * 1000) / 8760;
}

/** Years on a battery, counting self-discharge; above 15 the cell's own life rules. */
export function lifeYears(avgUa: number, mah: number): number {
  const total = avgUa + selfDischargeUa(mah);
  return Math.round(((mah * 0.8 * 1000) / total / 24 / 365) * 10) / 10;
}

export const MAX_CREDIBLE_YEARS = 15;
