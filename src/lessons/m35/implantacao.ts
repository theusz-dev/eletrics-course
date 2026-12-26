/**
 * Lesson 35.5: ion implantation. The as-implanted profile is close to a
 * Gaussian centred at the projected range Rp with straggle ΔRp:
 *
 *   N(x) = Φ / (√(2π)·ΔRp) · exp(−(x − Rp)² / (2·ΔRp²))
 *
 * Rp and ΔRp for boron, phosphorus and arsenic in silicon from the classic
 * LSS range tables (typical values), interpolated log-log in energy.
 */

export type IonId = 'boro' | 'fosforo' | 'arsenio';

export interface Ion {
  id: IonId;
  label: string;
  /** Type of silicon it makes. */
  type: 'P' | 'N';
  /** [energy keV, Rp nm, ΔRp nm] */
  table: [number, number, number][];
}

export const IONS: Ion[] = [
  {
    id: 'boro',
    label: 'Boro (deixa o silício tipo P)',
    type: 'P',
    table: [
      [10, 33, 17],
      [30, 99, 37],
      [100, 307, 69],
      [200, 529, 89],
    ],
  },
  {
    id: 'fosforo',
    label: 'Fósforo (tipo N)',
    type: 'N',
    table: [
      [10, 14, 7],
      [30, 42, 20],
      [100, 135, 53],
      [200, 254, 81],
    ],
  },
  {
    id: 'arsenio',
    label: 'Arsênio (tipo N, raso)',
    type: 'N',
    table: [
      [10, 10, 4],
      [30, 23, 8],
      [100, 58, 21],
      [200, 111, 38],
    ],
  },
];

export const findIon = (id: string) => IONS.find((i) => i.id === id) ?? IONS[0]!;

/** Projected range and straggle (nm) at `kev`. */
export function range(ion: Ion, kev: number): { rp: number; drp: number } {
  const t = ion.table;
  let i = 0;
  while (i < t.length - 2 && kev > t[i + 1]![0]) i++;
  const [e0, r0, d0] = t[i]!;
  const [e1, r1, d1] = t[i + 1]!;
  const f = Math.log(kev / e0) / Math.log(e1 / e0);
  const lerp = (a: number, b: number) => Math.exp(Math.log(a) + f * (Math.log(b) - Math.log(a)));
  return { rp: lerp(r0, r1), drp: lerp(d0, d1) };
}

/** Peak concentration (cm⁻³) for a dose Φ (cm⁻²). */
export function peak(ion: Ion, kev: number, dose: number): number {
  const { drp } = range(ion, kev);
  return dose / (Math.sqrt(2 * Math.PI) * drp * 1e-7);
}

/** Concentration (cm⁻³) at depth x (nm). */
export function concentration(ion: Ion, kev: number, dose: number, x: number): number {
  const { rp, drp } = range(ion, kev);
  return peak(ion, kev, dose) * Math.exp(-((x - rp) ** 2) / (2 * drp * drp));
}

/**
 * Junction depth (nm): where the implanted dopant falls to the background
 * doping of the opposite type. `null` if the peak never reaches it.
 */
export function junctionDepth(ion: Ion, kev: number, dose: number, background: number) {
  const n = peak(ion, kev, dose);
  if (n <= background) return null;
  const { rp, drp } = range(ion, kev);
  return rp + drp * Math.sqrt(2 * Math.log(n / background));
}

/** Electron charge (C). */
const Q = 1.602e-19;
/** Area of a 300 mm wafer (cm²). */
export const WAFER_300_AREA = Math.PI * 15 ** 2;

/** Seconds to implant a dose on a 300 mm wafer with a beam of `amps` (singly charged ions). */
export const implantTime = (dose: number, amps: number) => (dose * Q * WAFER_300_AREA) / amps;
