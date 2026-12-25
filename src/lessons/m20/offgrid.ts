/**
 * Lesson 20.5: a week of an off-grid house with cloudy days, day by day.
 * Unit-tested.
 */

/** Sun of each day relative to a clear one (4,7 h of full sun). */
export const WEEK_SUN = [1, 1, 0.35, 0.25, 0.3, 0.8, 1] as const;
export const DAY_NAMES = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'] as const;
const PSH = 4.7;

/** Daily consumption (kWh) of the loads that must not stop, and of the rest. */
export const ESSENTIAL = 1.8;
export const OTHER = 2.7;
/** Lowest state of charge the battery is taken to. */
export const FLOOR = 0.1;

export interface OffGridDay {
  /** State of charge at the end of the day (0–1). */
  soc: number;
  /** Energy the loads asked for and did not get (kWh). */
  missing: number;
  /** Non-essential loads were switched off. */
  shed: boolean;
}

export function week(kwp: number, batteryKwh: number, shedding: boolean): OffGridDay[] {
  let stored = batteryKwh * 0.9;
  return WEEK_SUN.map((sun) => {
    const gain = kwp * PSH * sun * 0.7;
    const shed = shedding && stored / batteryKwh < 0.5;
    const load = ESSENTIAL + (shed ? 0 : OTHER);
    const after = stored + gain - load;
    const floor = batteryKwh * FLOOR;
    const missing = Math.max(0, floor - after);
    stored = Math.min(batteryKwh, Math.max(floor, after));
    return { soc: stored / batteryKwh, missing, shed };
  });
}

/** Battery (kWh) to run `daily` kWh for `days` without sun, using `dod` of it. */
export function capacityFor(daily: number, days: number, dod: number): number {
  return (daily * days) / dod;
}
