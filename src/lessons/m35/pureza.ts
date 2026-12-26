/**
 * Lesson 35.3: why silicon for chips is purified to nine or more nines.
 * Silicon has 5,0 × 10²² atoms per cm³; a purity of n nines leaves a
 * fraction 10⁻ⁿ of other atoms. Compared with the doping levels of a chip
 * (typical values) and the intrinsic carrier density at 25 °C.
 */

/** Atoms of silicon per cm³. */
export const SI_ATOMS = 5.0e22;
/** Intrinsic carrier density of silicon at about 300 K (cm⁻³). */
export const INTRINSIC = 1.0e10;

export const DOPING = [
  { id: 'substrato', label: 'Substrato do wafer (dopagem leve)', density: 1e15 },
  { id: 'canal', label: 'Região do canal', density: 1e17 },
  { id: 'fonte', label: 'Fonte e dreno (dopagem forte)', density: 1e20 },
] as const;

export const GRADES = [
  { nines: 2, label: 'Silício metalúrgico (para ligas de alumínio e silicones)' },
  { nines: 6, label: 'Silício de grau solar (típico)' },
  { nines: 9, label: 'Silício de grau eletrônico (9 a 11 noves)' },
] as const;

/** Impurity atoms per cm³ at a purity of `nines` nines (99,9…%). */
export const impurities = (nines: number) => SI_ATOMS * 10 ** -nines;

/** Purity written out: 3 → "99,9 %". */
export function purityText(nines: number): string {
  if (nines <= 2) return `${'9'.repeat(nines)} %`;
  return `99,${'9'.repeat(nines - 2)} %`;
}

/**
 * 'ok' when stray atoms are at most a tenth of the lightest doping a chip
 * uses, 'solar' when they only allow solar cells, 'ruim' otherwise.
 */
export function verdict(nines: number): 'ok' | 'solar' | 'ruim' {
  const n = impurities(nines);
  if (n <= DOPING[0].density / 10) return 'ok';
  if (n <= 1e17) return 'solar';
  return 'ruim';
}
