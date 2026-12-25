/**
 * Lesson 20.6: four LiFePO4 cells in series, one of them weaker or ahead in
 * charge, charged and discharged with or without a BMS. Unit-tested.
 */

/** Resting voltage of a LiFePO4 cell against state of charge; the ends are steep. */
const CURVE: readonly (readonly [number, number])[] = [
  [-0.05, 1.8],
  [0, 2.5],
  [0.05, 3.0],
  [0.1, 3.18],
  [0.3, 3.26],
  [0.7, 3.32],
  [0.95, 3.38],
  [1, 3.55],
  [1.05, 4.0],
];

export function cellVoltage(soc: number): number {
  const x = Math.min(1.05, Math.max(-0.05, soc));
  const k = Math.max(
    1,
    CURVE.findIndex(([s]) => s >= x),
  );
  const [x0, y0] = CURVE[k - 1]!;
  const [x1, y1] = CURVE[k]!;
  return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
}

export const CELL_MAX = 3.65;
export const CELL_MIN = 2.5;
export const PACK_MAX = 14.4;
export const PACK_MIN = 10.8;

export interface Pack {
  /** State of charge of each cell. */
  soc: number[];
  /** Why the current stopped, or null while it flows. */
  stop: 'bms' | 'pack' | null;
}

/**
 * Charges or discharges until something stops it: without a BMS only the
 * charger or inverter, which sees the whole pack; with it, the first cell that
 * leaves its limits. A balancing BMS also bleeds the cells that are ahead, so
 * all finish full.
 */
export function cycle(start: readonly number[], charging: boolean, bms: boolean): Pack {
  const soc = [...start];
  const step = charging ? 0.001 : -0.001;
  for (let n = 0; n < 2000; n++) {
    const v = soc.map(cellVoltage);
    const total = v.reduce((a, b) => a + b, 0);
    if (bms && (charging ? v.some((x) => x >= CELL_MAX) : v.some((x) => x <= CELL_MIN)))
      return { soc, stop: 'bms' };
    if (charging ? total >= PACK_MAX : total <= PACK_MIN) return { soc, stop: 'pack' };
    soc.forEach((s, i) => (soc[i] = s + step));
  }
  return { soc, stop: null };
}

/** Balancing bleeds the fuller cells down to the emptiest. */
export function balanceCells(soc: readonly number[]): number[] {
  const low = Math.min(...soc);
  return soc.map(() => low);
}
