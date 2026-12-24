/**
 * The 3D bench (`Bancada 3D`): any circuit of the course built with real
 * parts on wooden bench modules, driven by the same simulation as the
 * schematic. One file per device type in `devices/` (the file name is the
 * type) says which part of the kit stands for it; the bench does the rest.
 */
import type { ParamValue } from '../../engine/contract';
import type { PartProps, Vec3 } from '../types';

/** What a device may read: its parameters and the live simulation. */
export interface BenchContext {
  params: Record<string, ParamValue>;
  /** Numeric parameter. */
  num: (param: string, fallback?: number) => number;
  /** Boolean parameter. */
  on: (param: string) => boolean;
  /** Live reading, rounded to `step` so the part only redraws on a visible change. */
  read: (readout: string, step?: number, fallback?: number) => number;
  /** Live yes/no reading (`burned`, `closed`). */
  flag: (readout: string) => boolean;
}

export interface BenchLight {
  color: string;
  /** 0..1 */
  brightness: number;
  /** Height of the source above the module (mm). */
  y: number;
}

export interface BenchDevice {
  /** Part of the 3D kit. */
  part: (c: BenchContext) => string;
  props?: (c: BenchContext) => PartProps;
  /** Largest box the part may take on the module (mm): along x, height, depth. */
  size: Vec3;
  /** Lies along its terminals (resistors, fuses); other parts always face the student. */
  axial?: boolean;
  /** Extra rotation of the part (radians). */
  turn?: Vec3;
  /** Fraction of the part's height hidden in the module (pins, solder lugs). */
  sink?: number;
  /** Light the part casts on the bench. */
  light?: (c: BenchContext) => BenchLight | null;
  /** Readings that mean the part was destroyed: smoke comes out once. */
  failure?: string[];
}
