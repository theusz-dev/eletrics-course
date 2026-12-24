/**
 * Lesson 20.9: from the consumption of the house to panels, strings, inverter
 * and energy, with the sun of sol.ts and the string checks of strings.ts.
 * Unit-tested.
 */
import { CITIES, energyPerDay, panelsNeeded, yearMean } from './sol';
import { checkInverter } from './strings';

export const PANEL_WATTS = 330;
/** Roof area of one panel with its gaps (m²). */
export const PANEL_AREA = 1.75;
export const INVERTERS_KW = [1.5, 2, 3, 4, 5, 6, 8, 10] as const;
export const MINIMUM: Record<string, number> = { mono: 30, bi: 50, tri: 100 };

export interface PlanInput {
  city: string;
  facing: number;
  tilt: number;
  /** Average monthly consumption (kWh). */
  monthly: number;
  connection: 'mono' | 'bi' | 'tri';
}

export interface Plan {
  psh: number;
  panels: number;
  kwp: number;
  yearly: number;
  area: number;
  inverter: number;
  /** Panels of each string. */
  strings: number[];
  fits: boolean;
}

export function plan(input: PlanInput): Plan {
  const city = CITIES.find((c) => c.id === input.city)!;
  const psh = yearMean(city, input.facing, input.tilt);
  const target = Math.max(0, input.monthly - MINIMUM[input.connection]!);
  const panels = Math.max(2, panelsNeeded(target, PANEL_WATTS, psh));
  const kwp = (panels * PANEL_WATTS) / 1000;
  // An inverter of at least 80 % of the panels' peak (common oversizing).
  const inverter = INVERTERS_KW.find((kw) => kw >= kwp * 0.8) ?? INVERTERS_KW.at(-1)!;
  const longest = 12;
  const count = Math.ceil(panels / longest);
  const strings = Array.from(
    { length: count },
    (_, i) => Math.floor(panels / count) + (i < panels % count ? 1 : 0),
  );
  const fits = strings.every(
    (series) =>
      checkInverter({
        series,
        parallel: 1,
        irradiance: 1000,
        temperature: 25,
        shaded: 0,
        bypass: true,
      }).tone === 'ok',
  );
  return {
    psh,
    panels,
    kwp,
    yearly: energyPerDay(kwp, psh) * 365,
    area: panels * PANEL_AREA,
    inverter,
    strings,
    // The example inverter has two inputs.
    fits: fits && strings.length <= 2,
  };
}
