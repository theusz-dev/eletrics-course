/** Parallel plate capacitor of lesson 4.3: C = εr · ε0 · A / d. */
const EPSILON_0 = 8.854e-12;

export const DIELECTRICS = {
  ar: { label: 'Ar', er: 1 },
  papel: { label: 'Papel', er: 3.5 },
  vidro: { label: 'Vidro', er: 7 },
} as const;

export type Dielectric = keyof typeof DIELECTRICS;

/** Capacitance (F) of two square plates: side and gap in millimetres. */
export function plateCapacitance(side: number, gap: number, dielectric: Dielectric): number {
  return (DIELECTRICS[dielectric].er * EPSILON_0 * (side / 1000) ** 2) / (gap / 1000);
}
