/**
 * Lesson 20.8: the house loads and the car charger sharing a single-phase
 * 220 V supply. Unit-tested.
 */

export const VOLTS = 220;
/** Lowest current a car accepts in alternating current (IEC 61851). */
export const MIN_CHARGE = 6;

export const LOADS = [
  { id: 'base', label: 'Geladeira, luzes e tomadas', watts: 800 },
  { id: 'chuveiro', label: 'Chuveiro', watts: 5500 },
  { id: 'forno', label: 'Forno elétrico', watts: 2000 },
  { id: 'ar', label: 'Ar-condicionado', watts: 1400 },
  { id: 'micro', label: 'Micro-ondas', watts: 1400 },
] as const;

export function houseAmps(on: readonly string[]): number {
  return LOADS.filter((l) => on.includes(l.id)).reduce((a, l) => a + l.watts, 0) / VOLTS;
}

/** Current the charger may use when it manages the load: what is left, or 0. */
export function managed(house: number, breaker: number, wanted: number): number {
  const left = Math.floor(breaker - house);
  return left < MIN_CHARGE ? 0 : Math.min(wanted, left);
}

/** Hours to put `kwh` into the battery at `amps`, with 90 % efficiency. */
export function hours(kwh: number, amps: number): number {
  return amps > 0 ? kwh / (((amps * VOLTS) / 1000) * 0.9) : Infinity;
}
