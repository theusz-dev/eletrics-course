/**
 * Lesson 35.8: what happens to a transistor and to the chip when every
 * dimension shrinks by κ (κ = √2 per generation, area halves). Three regimes:
 *
 * - `dennard`: voltage shrinks with the dimensions (until about 2005);
 * - `tensao`: voltage stuck, clock still rising (what broke it);
 * - `hoje`: voltage and clock nearly stuck, only density grows.
 *
 * Values are multipliers relative to the starting generation.
 */

export type Regime = 'dennard' | 'tensao' | 'hoje';

export const REGIMES: { id: Regime; label: string }[] = [
  { id: 'dennard', label: 'Dennard: tensão cai junto (até ~2005)' },
  { id: 'tensao', label: 'Tensão travada, clock subindo' },
  { id: 'hoje', label: 'Tensão e clock travados (hoje)' },
];

export interface Scaling {
  /** Linear dimensions (L, W, óxido). */
  size: number;
  voltage: number;
  capacitance: number;
  frequency: number;
  /** Power of one transistor switching: C·V²·f. */
  power: number;
  /** Transistors per area. */
  density: number;
  /** Power per area. */
  powerDensity: number;
}

export function scale(generations: number, regime: Regime): Scaling {
  const k = Math.SQRT2 ** generations;
  const size = 1 / k;
  const capacitance = 1 / k;
  const voltage = regime === 'dennard' ? 1 / k : 1;
  const frequency = regime === 'hoje' ? 1 : k;
  const power = capacitance * voltage ** 2 * frequency;
  const density = k * k;
  return { size, voltage, capacitance, frequency, power, density, powerDensity: power * density };
}

/** Transistors of a chip that started with `start` and doubled every `years` years. */
export const moore = (start: number, years: number, every = 2) => start * 2 ** (years / every);
