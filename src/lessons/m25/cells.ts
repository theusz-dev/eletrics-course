/**
 * Lessons 25.1 and 25.2: resting voltage of the common lithium chemistries
 * against state of charge, and a pack built from cylindrical cells. Typical
 * values, not one manufacturer's datasheet. Unit-tested.
 */
import { interp } from './fmt';

export type Chemistry = 'nmc' | 'lfp' | 'lto';

export interface ChemistryInfo {
  name: string;
  /** Nominal, full (end of charge) and empty (cut-off) voltage per cell. */
  nominal: number;
  full: number;
  empty: number;
  /** Typical energy per kilogram of cell (Wh/kg). */
  whPerKg: [number, number];
  /** Typical cycles to 80 % of the capacity. */
  cycles: [number, number];
  /** Resting voltage against state of charge (0 to 1). */
  curve: readonly (readonly [number, number])[];
}

export const CHEMISTRIES: Record<Chemistry, ChemistryInfo> = {
  nmc: {
    name: 'NMC (níquel, manganês e cobalto)',
    nominal: 3.6,
    full: 4.2,
    empty: 3.0,
    whPerKg: [200, 270],
    cycles: [500, 1500],
    curve: [
      [0, 3.0],
      [0.05, 3.3],
      [0.1, 3.45],
      [0.2, 3.55],
      [0.4, 3.66],
      [0.6, 3.8],
      [0.8, 3.95],
      [0.9, 4.06],
      [1, 4.2],
    ],
  },
  lfp: {
    name: 'LFP (fosfato de ferro-lítio)',
    nominal: 3.2,
    full: 3.65,
    empty: 2.5,
    whPerKg: [120, 180],
    cycles: [2000, 6000],
    curve: [
      [0, 2.5],
      [0.05, 3.0],
      [0.1, 3.18],
      [0.3, 3.26],
      [0.7, 3.32],
      [0.95, 3.38],
      [1, 3.6],
    ],
  },
  lto: {
    name: 'LTO (titanato de lítio)',
    nominal: 2.4,
    full: 2.8,
    empty: 1.6,
    whPerKg: [60, 90],
    cycles: [10000, 20000],
    curve: [
      [0, 1.6],
      [0.05, 2.0],
      [0.1, 2.15],
      [0.5, 2.33],
      [0.9, 2.5],
      [1, 2.75],
    ],
  },
};

export function restVoltage(chem: Chemistry, soc: number): number {
  return interp(CHEMISTRIES[chem].curve, soc);
}

/** Change of resting voltage between 20 % and 80 %: how much the voltage tells about the charge. */
export function midSlope(chem: Chemistry): number {
  return restVoltage(chem, 0.8) - restVoltage(chem, 0.2);
}

export type CellFormat = '18650' | '21700';

export const CELLS: Record<
  CellFormat,
  { mah: number; amps: number; grams: number; resistance: number }
> = {
  // Typical NMC energy cells; high-power cells trade capacity for current.
  '18650': { mah: 3000, amps: 10, grams: 47, resistance: 0.03 },
  '21700': { mah: 5000, amps: 15, grams: 69, resistance: 0.02 },
};

export interface Pack {
  nominal: number;
  full: number;
  empty: number;
  ah: number;
  wh: number;
  /** Continuous current the cells allow. */
  amps: number;
  watts: number;
  /** Mass of the cells alone. */
  kg: number;
  cells: number;
  /** Internal resistance of the whole pack. */
  resistance: number;
}

export function buildPack(series: number, parallel: number, format: CellFormat): Pack {
  const c = CELLS[format];
  const chem = CHEMISTRIES.nmc;
  const nominal = series * chem.nominal;
  const ah = (parallel * c.mah) / 1000;
  const amps = parallel * c.amps;
  return {
    nominal,
    full: series * chem.full,
    empty: series * chem.empty,
    ah,
    wh: nominal * ah,
    amps,
    watts: nominal * amps,
    kg: (series * parallel * c.grams) / 1000,
    cells: series * parallel,
    resistance: (series * c.resistance) / parallel,
  };
}

/** Common systems and the cell count in series they use. */
export const SYSTEMS: readonly (readonly [number, string])[] = [
  [7, '24 V (patinete pequeno)'],
  [10, '36 V (bicicleta e patinete)'],
  [13, '48 V (bicicleta e patinete potentes)'],
  [14, '52 V'],
  [20, '72 V (moto elétrica pequena)'],
];
