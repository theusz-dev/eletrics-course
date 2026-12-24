/**
 * Photovoltaic module: every cell is the single-diode model (photocurrent,
 * junction, series and shunt resistance) with reverse breakdown; the cells
 * sit in series in groups, each with a bypass diode in the junction box. In a
 * shaded group, its weakest cell gets less light than the others.
 *
 * The defaults are a typical 60-cell, 330 W module. The numbers are for
 * teaching, not from a datasheet. `moduleVoltage` solves the module alone, for
 * plotting curves; the `solar-panel` device stamps the same equations.
 */
import { KELVIN } from './constants';
import { Junction, VT, type JunctionSpec } from './junction';

/** Boltzmann constant over the electron charge (V/K). */
const K_Q = 8.617333262e-5;
/** Band gap of silicon (eV). */
const BAND_GAP = 1.12;
const T_STC = 25;

/** Ideality factor, series and shunt resistance of one cell (Ω). */
const CELL_N = 1.2;
const CELL_RS = 0.0025;
const CELL_RSH = 15;
/** Current temperature coefficient (1/°C). */
const ALPHA_I = 0.0005;
/** Light that still reaches a fully shaded cell (diffuse light around the shadow). */
export const SHADE_LEFT = 0.15;

/** Reverse breakdown of one cell: −15 V at 1 mA. */
const CELL_BV = 15;
const CELL_IBV = 1e-3;
/** Bypass diode: Schottky, about 0,5 V at 10 A. */
export const BYPASS_DIODE = { is: 1e-5, n: 1.4 } as const;

export interface PvModule {
  /** Cells in series. */
  cells: number;
  /** Groups of cells, each with its bypass diode. */
  groups: number;
  /** Short-circuit current and open-circuit voltage at 1.000 W/m² and 25 °C. */
  isc: number;
  voc: number;
}

export interface PvConditions {
  /** Irradiance on the module (W/m²). */
  irradiance: number;
  /** Cell temperature (°C). */
  temperature: number;
  /** Fraction of the weakest cell of a shaded group that is in the shadow (0 to 1). */
  shade: number;
  /** How many groups the shadow touches. */
  shadedGroups: number;
  /** Bypass diodes in the junction box. */
  bypass: boolean;
}

export const TYPICAL_MODULE: PvModule = { cells: 60, groups: 3, isc: 10.4, voc: 40.6 };
export const STC: PvConditions = {
  irradiance: 1000,
  temperature: T_STC,
  shade: 0,
  shadedGroups: 0,
  bypass: true,
};

/** `cells` identical cells in series, as one junction with a current source and a shunt. */
export interface CellBlock {
  cells: number;
  /** Photocurrent (A). */
  iph: number;
  /** The cells' junctions as one (the temperature is in `is` and `n`). */
  junction: JunctionSpec;
  /** Shunt resistance (Ω). */
  rsh: number;
}

export interface GroupModel {
  /** The cells in full light, and the weakest one apart, in series. */
  sunny: CellBlock;
  weak: CellBlock;
  /** Series resistance of the whole group (Ω). */
  rs: number;
}

/** Electrical model of each group under the given conditions. */
export function moduleGroups(m: PvModule, c: PvConditions): GroupModel[] {
  const t = c.temperature + KELVIN;
  const tStc = T_STC + KELVIN;
  const isStc = m.isc / Math.expm1(m.voc / m.cells / (CELL_N * K_Q * tStc));
  const is =
    isStc * (t / tStc) ** 3 * Math.exp((BAND_GAP / (CELL_N * K_Q)) * (1 / tStc - 1 / t));
  const iph =
    m.isc * (Math.max(0, c.irradiance) / 1000) * (1 + ALPHA_I * (c.temperature - T_STC));
  const n = (CELL_N * K_Q * t) / VT;
  const perGroup = m.cells / m.groups;
  const shade = Math.min(1, Math.max(0, c.shade));
  const block = (cells: number, light: number): CellBlock => ({
    cells,
    iph: iph * light,
    junction: { is, n: n * cells, bv: CELL_BV * cells, ibv: CELL_IBV },
    rsh: CELL_RSH * cells,
  });
  return Array.from({ length: m.groups }, (_, g) => ({
    sunny: block(perGroup - 1, 1),
    weak: block(1, g < c.shadedGroups ? 1 - (1 - SHADE_LEFT) * shade : 1),
    rs: CELL_RS * perGroup,
  }));
}

/** Voltage of a block that carries `current` (V), by bisection on the junction voltage. */
function blockVoltage(b: CellBlock, current: number): number {
  const junction = new Junction(b.junction);
  let lo = -(CELL_BV + 5) * b.cells;
  let hi = junction.nvt * Math.log(b.iph / junction.is + 1) + 0.01;
  for (let k = 0; k < 60; k++) {
    const v = (lo + hi) / 2;
    if (b.iph - junction.at(v).i - v / b.rsh > current) lo = v;
    else hi = v;
  }
  return (lo + hi) / 2;
}

/** Voltage of a bypass diode that carries `current` (V). */
export function bypassDrop(current: number): number {
  return BYPASS_DIODE.n * VT * Math.log(Math.max(0, current) / BYPASS_DIODE.is + 1);
}

/** Voltage of a group that carries `current` (V), and whether its bypass diode takes part of it. */
function groupVoltage(m: PvModule, g: GroupModel, current: number, bypass: boolean) {
  const own = (i: number) => blockVoltage(g.sunny, i) + blockVoltage(g.weak, i) - i * g.rs;
  const v = own(current);
  if (!bypass || v >= 0) return { v, bypassed: false };
  // The cells take what they can at the voltage of the diode, which carries the rest.
  let lo = 0;
  let hi = current;
  for (let k = 0; k < 40; k++) {
    const i = (lo + hi) / 2;
    if (own(i) + bypassDrop(current - i) > 0) lo = i;
    else hi = i;
  }
  const rest = current - (lo + hi) / 2;
  return { v: -bypassDrop(rest), bypassed: rest > 0.02 * m.isc };
}

/** Module voltage at `current` (V), and how many groups their diode bypasses. */
export function moduleVoltage(
  m: PvModule,
  c: PvConditions,
  current: number,
): { v: number; bypassed: number } {
  let v = 0;
  let bypassed = 0;
  // Groups with the same light have the same voltage.
  const seen = new Map<number, ReturnType<typeof groupVoltage>>();
  for (const g of moduleGroups(m, c)) {
    let r = seen.get(g.weak.iph);
    if (!r) seen.set(g.weak.iph, (r = groupVoltage(m, g, current, c.bypass)));
    v += r.v;
    if (r.bypassed) bypassed++;
  }
  return { v, bypassed };
}
