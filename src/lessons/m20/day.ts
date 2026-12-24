/**
 * Lesson 20.4: one day of a 300 kWh house with panels, hour by hour, and a
 * simplified monthly bill under Lei 14.300. The tariffs are round example
 * values, not those of any distributor. Unit-tested.
 */

/** Consumption of each hour (kWh), from midnight; about 10 kWh in the day. */
export const LOAD = [
  0.2, 0.18, 0.17, 0.17, 0.18, 0.25, 0.5, 0.55, 0.35, 0.3, 0.32, 0.4, 0.5, 0.4, 0.32, 0.3, 0.35,
  0.5, 0.85, 1.0, 0.8, 0.6, 0.45, 0.26,
] as const;

/** Generation of each hour (kWh) of `kwp` with `psh` hours of full sun, sunrise at 6 and sunset at 18. */
export function generation(kwp: number, psh: number): number[] {
  const shape = Array.from({ length: 24 }, (_, h) =>
    h >= 6 && h < 18 ? Math.sin(((h - 6 + 0.5) / 12) * Math.PI) ** 1.3 : 0,
  );
  const total = shape.reduce((a, b) => a + b, 0);
  return shape.map((s) => (s / total) * kwp * psh * 0.8);
}

export interface DayBalance {
  generated: number;
  consumed: number;
  /** Used at the moment it is generated. */
  self: number;
  injected: number;
  bought: number;
}

export function balance(gen: readonly number[], load: readonly number[] = LOAD): DayBalance {
  const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
  const self = gen.reduce((acc, g, h) => acc + Math.min(g, load[h]!), 0);
  const generated = sum(gen);
  const consumed = sum(load);
  return { generated, consumed, self, injected: generated - self, bought: consumed - self };
}

/** Example tariff (R$/kWh) and its "Fio B" slice. */
export const TARIFF = 1;
export const FIO_B = 0.3;

/** Share of the Fio B charged on compensated energy, by year, for systems connected after 6/1/2023. */
export const FIO_B_SHARE: Record<number, number> = {
  2025: 0.45,
  2026: 0.6,
  2027: 0.75,
  2028: 0.9,
};

/**
 * Monthly bill (R$): the energy not compensated at the full tariff plus the
 * Fio B share on the compensated energy, never below the availability cost.
 */
export function monthlyBill(bought: number, injected: number, year: number, minimumKwh = 50) {
  const compensated = Math.min(bought, injected);
  const value = (bought - compensated) * TARIFF + compensated * FIO_B * (FIO_B_SHARE[year] ?? 0.9);
  return Math.max(value, minimumKwh * TARIFF);
}
