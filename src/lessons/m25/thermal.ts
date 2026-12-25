/**
 * Lesson 25.8: heat balance of one cell, to show thermal runaway. Heat in:
 * I²R plus the reactions inside, which grow fast with temperature; heat out:
 * proportional to the difference to the air. Above a point the cell heats
 * itself faster than it can lose heat. Simplified numbers for an 18650-size
 * NMC cell; the real onset depends on the chemistry and the charge.
 * Unit-tested.
 */

export interface CellHeat {
  /** Joules per kelvin (mass × specific heat). */
  heatCapacity: number;
  /** Watts lost per kelvin above the air. */
  cooling: number;
  /** Internal resistance (Ω). */
  resistance: number;
}

export const CELL_18650: CellHeat = { heatCapacity: 45, cooling: 0.1, resistance: 0.025 };

/** Self-heating of the reactions inside (W) at `celsius`, scaled by the charge (0..1). */
export function reactionWatts(celsius: number, soc: number): number {
  // Negligible at room temperature, doubling about every 8 °C, typical of the trend.
  const scale = 0.25 + soc * 0.75;
  return scale * 0.02 * Math.pow(2, (celsius - 80) / 8);
}

export interface Run {
  /** [seconds, °C] */
  points: [number, number][];
  /** Reached runaway (above 180 °C). */
  runaway: boolean;
  peak: number;
  /** Time to runaway (s), when it happens. */
  seconds: number | null;
}

/**
 * Integrates the temperature for `seconds` with current `amps`, an internal
 * short of `shortWatts` (a dent, a metal particle), the air at `air` °C and the
 * charge `soc`. The cell may also be next to a neighbour in runaway: `neighbour`
 * adds its heat (W).
 */
export function simulate({
  amps,
  shortWatts = 0,
  air = 25,
  soc = 1,
  seconds = 3600,
  neighbour = 0,
  cell = CELL_18650,
}: {
  amps: number;
  shortWatts?: number;
  air?: number;
  soc?: number;
  seconds?: number;
  neighbour?: number;
  cell?: CellHeat;
}): Run {
  let t = 0;
  let T = air;
  const dt = 1;
  const points: [number, number][] = [[0, T]];
  let peak = T;
  while (t < seconds) {
    const heatIn = amps * amps * cell.resistance + shortWatts + neighbour + reactionWatts(T, soc);
    const heatOut = cell.cooling * (T - air);
    T += ((heatIn - heatOut) * dt) / cell.heatCapacity;
    t += dt;
    peak = Math.max(peak, T);
    if (t % 20 === 0) points.push([t, Math.min(T, 400)]);
    if (T > 180) {
      points.push([t, 400]);
      return { points, runaway: true, peak: Math.max(peak, 400), seconds: t };
    }
  }
  return { points, runaway: false, peak, seconds: null };
}
