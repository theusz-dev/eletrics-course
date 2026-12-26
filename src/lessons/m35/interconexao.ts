/**
 * Lesson 35.7: the delay of a wire on a chip. A distributed RC line: the
 * 50 % delay of a step is about 0,38·R·C, with R = ρ·L/(w·t) and a
 * capacitance per length that barely changes with the wire size (about
 * 0,2 fF/µm, typical). Thin copper conducts worse than bulk copper (electrons
 * bounce off the walls and grain boundaries); a simple model:
 * ρ = ρ₀·(1 + 40 nm / w).
 */

/** Resistivity of bulk copper (Ω·m). */
export const RHO_CU = 1.7e-8;
/** Capacitance per metre of wire (F/m): 0,2 fF/µm. */
export const C_PER_M = 0.2e-15 / 1e-6;
/** Delay of a small logic gate (s), for comparison. */
export const GATE_DELAY = 10e-12;

export interface Layer {
  id: string;
  label: string;
  /** Width and thickness (m). */
  w: number;
  t: number;
}

export const LAYERS: Layer[] = [
  { id: 'local', label: 'Local (M1, a mais fina)', w: 20e-9, t: 40e-9 },
  { id: 'intermediaria', label: 'Intermediária', w: 40e-9, t: 80e-9 },
  { id: 'semi-global', label: 'Semiglobal', w: 200e-9, t: 400e-9 },
  { id: 'global', label: 'Global (as de cima, grossas)', w: 1e-6, t: 2e-6 },
];

export const findLayer = (id: string) => LAYERS.find((l) => l.id === id) ?? LAYERS[0]!;

/** Effective resistivity of a copper wire `w` wide (Ω·m). */
export const resistivity = (w: number) => RHO_CU * (1 + 40e-9 / w);

/** Resistance (Ω) of `length` metres of wire on a layer. */
export const wireResistance = (layer: Layer, length: number) =>
  (resistivity(layer.w) * length) / (layer.w * layer.t);

export const wireCapacitance = (length: number) => C_PER_M * length;

/** 50 % delay (s) of a distributed RC wire. */
export const wireDelay = (layer: Layer, length: number) =>
  0.38 * wireResistance(layer, length) * wireCapacitance(length);

/** Current density (A/m²) for a current `amps` on a layer. */
export const currentDensity = (layer: Layer, amps: number) => amps / (layer.w * layer.t);
