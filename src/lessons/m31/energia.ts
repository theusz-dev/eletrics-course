/**
 * Lesson 31.2: how much a small satellite's solar cells deliver. Typical
 * figures: a 26,6 cm² space cell, 29,5 % for triple junction and 15 % for
 * silicon at the start of life, and 15 % lost to temperature, wiring and
 * ageing. A tumbling body sees on average a quarter of its cell area (true
 * for any convex body, and for a flat panel with cells on one side).
 */
import { eclipseFraction } from './orbita';

/** Solar irradiance above the atmosphere (W/m²). */
export const SOLAR_CONSTANT = 1361;
/** Typical irradiance at the ground at noon on a clear day (W/m²). */
export const GROUND_SUN = 1000;
/** Area of one space solar cell (cm²). */
export const CELL_AREA_CM2 = 26.6;
/** What is left after temperature, wiring and ageing. */
export const LOSSES = 0.85;

export const CELLS = [
  { id: 'tripla', label: 'Tripla junção (espaço)', efficiency: 0.295 },
  { id: 'silicio', label: 'Silício', efficiency: 0.15 },
] as const;

export const CONFIGS = [
  { id: '1u', label: 'CubeSat 1U, células nas seis faces', cells: 12, pointed: 2 },
  { id: '3u', label: 'CubeSat 3U, células no corpo', cells: 32, pointed: 7 },
  { id: '3u-asas', label: 'CubeSat 3U com quatro painéis abertos', cells: 60, pointed: 35 },
] as const;

export const ATTITUDES = [
  { id: 'girando', label: 'Girando solto' },
  { id: 'apontado', label: 'Apontado para o sol' },
] as const;

export type CellId = (typeof CELLS)[number]['id'];
export type ConfigId = (typeof CONFIGS)[number]['id'];
export type AttitudeId = (typeof ATTITUDES)[number]['id'];

/** Power of one cell facing the sun squarely (W), before losses. */
export const cellPower = (cell: CellId) =>
  SOLAR_CONSTANT * (CELL_AREA_CM2 / 1e4) * CELLS.find((c) => c.id === cell)!.efficiency;

/** Cells that face the sun, on average. */
export function litCells(config: ConfigId, attitude: AttitudeId): number {
  const c = CONFIGS.find((x) => x.id === config)!;
  return attitude === 'girando' ? c.cells / 4 : c.pointed;
}

export interface PowerSetup {
  config: ConfigId;
  cell: CellId;
  attitude: AttitudeId;
  hKm: number;
  loadW: number;
}

export interface PowerBudget {
  sunW: number;
  averageW: number;
  eclipseFraction: number;
  /** Average power left over (W): negative means the battery runs down. */
  balanceW: number;
}

export function powerBudget(s: PowerSetup): PowerBudget {
  const sunW = litCells(s.config, s.attitude) * cellPower(s.cell) * LOSSES;
  const f = eclipseFraction(s.hKm);
  const averageW = sunW * (1 - f);
  return { sunW, averageW, eclipseFraction: f, balanceW: averageW - s.loadW };
}
