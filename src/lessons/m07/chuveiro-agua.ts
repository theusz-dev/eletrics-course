/**
 * Lesson 7.8: how hot the shower water gets. Every watt of the heating
 * element goes into the water flowing past it (the element is bare, inside
 * the water), so the temperature rise is ΔT = P / (ṁ·c), with ṁ the mass
 * flow and c the specific heat of water. One litre of water is taken as
 * 1 kg. Values of the shower are the lesson's (220 V, 7.500 W / 3.750 W).
 */

/** Specific heat of water (J/(kg·°C)). */
export const WATER_C = 4186;

export interface ShowerSetting {
  id: 'inverno' | 'verao';
  label: string;
  watts: number;
}

export const SETTINGS: ShowerSetting[] = [
  { id: 'verao', label: 'Verão', watts: 3750 },
  { id: 'inverno', label: 'Inverno', watts: 7500 },
];

export const VOLTAGE = 220;

/** Temperature rise (°C) with `watts` and a flow of `litresPerMinute`. */
export function temperatureRise(watts: number, litresPerMinute: number): number {
  const kgPerSecond = litresPerMinute / 60;
  return watts / (kgPerSecond * WATER_C);
}

/** Flow (L/min) that gives `rise` °C with `watts`. */
export function flowFor(watts: number, rise: number): number {
  return (watts / (rise * WATER_C)) * 60;
}

/** Energy of a bath of `minutes` (kWh). */
export function bathEnergy(watts: number, minutes: number): number {
  return (watts * minutes) / 60 / 1000;
}

/** How the water feels, in words. */
export function feel(celsius: number): string {
  if (celsius < 30) return 'fria';
  if (celsius < 36) return 'morna';
  if (celsius < 42) return 'quente e gostosa';
  if (celsius < 46) return 'bem quente';
  if (celsius < 50) return 'quente demais';
  return 'quente demais: pode escaldar';
}
