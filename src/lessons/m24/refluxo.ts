/**
 * Lesson 24.6: a simplified reflow profile (preheat, soak, peak, cooling)
 * and what goes wrong outside typical limits. The limits are typical values;
 * the paste and component datasheets rule.
 */
export const ALLOYS = {
  comChumbo: { label: 'Estanho-chumbo (Sn63Pb37)', liquidus: 183 },
  semChumbo: { label: 'Sem chumbo (SAC305)', liquidus: 217 },
} as const;
export type Alloy = keyof typeof ALLOYS;

export interface Profile {
  alloy: Alloy;
  /** Preheat ramp (°C/s). */
  ramp: number;
  /** Soak time (s). */
  soak: number;
  /** Peak temperature (°C). */
  peak: number;
  /** Seconds above the liquidus temperature. */
  above: number;
}

export type Problem = 'rampa' | 'patamar' | 'frio' | 'curto' | 'quente' | 'longo';

export const PROBLEMS: Record<Problem, string> = {
  rampa:
    'Rampa rápida demais: o solvente da pasta ferve e espirra bolinhas, e capacitores cerâmicos podem trincar.',
  patamar:
    'Patamar curto: a placa não fica toda na mesma temperatura, e um lado da peça funde antes do outro (efeito lápide).',
  frio: 'Pico baixo: a solda não funde ou não molha direito. A junta fica fosca e fraca.',
  curto: 'Pouco tempo acima da fusão: a solda não tem tempo de molhar a ilha e o terminal.',
  quente: 'Pico alto demais: peças plásticas deformam e semicondutores podem ser danificados.',
  longo:
    'Tempo demais acima da fusão: o fluxo acaba, a junta fica quebradiça e as ilhas podem soltar.',
};

export const START = 25;
export const SOAK_END_OFFSET = 30;

export function diagnose(p: Profile): Problem[] {
  const { liquidus } = ALLOYS[p.alloy];
  const out: Problem[] = [];
  if (p.ramp > 3) out.push('rampa');
  if (p.soak < 60) out.push('patamar');
  if (p.peak < liquidus + 20) out.push('frio');
  if (p.above < 30) out.push('curto');
  if (p.peak > 260) out.push('quente');
  if (p.above > 90) out.push('longo');
  return out;
}

/** Points [seconds, °C] of the drawn profile. */
export function curve(p: Profile): [number, number][] {
  const { liquidus } = ALLOYS[p.alloy];
  const soakStart = liquidus - 50;
  const soakEnd = liquidus - SOAK_END_OFFSET;
  const t1 = (soakStart - START) / p.ramp;
  const t2 = t1 + p.soak;
  const points: [number, number][] = [
    [0, START],
    [t1, soakStart],
    [t2, soakEnd],
  ];
  if (p.peak <= liquidus) {
    points.push([t2 + 30, p.peak]);
  } else {
    const up = t2 + 25;
    points.push([up, liquidus], [up + p.above / 2, p.peak], [up + p.above, liquidus]);
  }
  const [t, v] = points.at(-1)!;
  points.push([t + (v - 60) / 3, 60]);
  return points;
}
