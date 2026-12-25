/*
 * Lesson 29.3: a double-acting cylinder driven by a 5/2 valve, with one
 * solenoid and a spring or with two solenoids. Pure: time comes in as `dtMs`.
 */

export type ValveKind = 'simples' | 'duplo';

/** Where the spool is: air to the back (the rod comes out) or to the front. */
export type Spool = 'avanca' | 'recua';

export interface CylinderSpec {
  /** Bore (mm). */
  bore: number;
  /** Rod diameter (mm). */
  rod: number;
  /** Stroke (mm). */
  stroke: number;
  /** Speed set by the flow-control valves (mm/s). */
  speed: number;
}

export const CYLINDER: CylinderSpec = { bore: 32, rod: 12, stroke: 100, speed: 250 };

export interface Commands {
  /** Coil Y1 (advance). */
  y1: boolean;
  /** Coil Y2 (return); only on the double-solenoid valve. */
  y2: boolean;
  /** 24 V of the outputs (a power cut or an emergency stop removes it). */
  power: boolean;
  /** Compressed air reaches the valve. */
  air: boolean;
}

export interface PneumaticState {
  spool: Spool;
  /** Rod travel (mm), 0 = retracted. */
  x: number;
}

export const initialPneumatic = (): PneumaticState => ({ spool: 'recua', x: 0 });

/** Where the spool goes with these commands. */
export function spoolFor(kind: ValveKind, previous: Spool, c: Commands): Spool {
  const y1 = c.power && c.y1;
  const y2 = c.power && c.y2;
  if (kind === 'simples') return y1 ? 'avanca' : 'recua';
  // Double solenoid: the spool stays where the last pulse left it.
  if (y1 && !y2) return 'avanca';
  if (y2 && !y1) return 'recua';
  return previous;
}

export function stepPneumatic(
  state: PneumaticState,
  kind: ValveKind,
  c: Commands,
  dtMs: number,
  spec: CylinderSpec = CYLINDER,
): PneumaticState {
  const spool = spoolFor(kind, state.spool, c);
  if (!c.air) return { spool, x: state.x };
  const target = spool === 'avanca' ? spec.stroke : 0;
  const move = (spec.speed * dtMs) / 1000;
  const x = target > state.x ? Math.min(target, state.x + move) : Math.max(target, state.x - move);
  return { spool, x };
}

/** Magnetic sensors on the barrel: B0 retracted, B1 advanced. */
export function sensors(state: PneumaticState, spec: CylinderSpec = CYLINDER) {
  return { b0: state.x <= 1, b1: state.x >= spec.stroke - 1 };
}

/** Theoretical forces (N) at a gauge pressure in bar: F = p · A. */
export function forces(pressureBar: number, spec: CylinderSpec = CYLINDER) {
  const p = pressureBar * 0.1; // N/mm²
  const full = (Math.PI * spec.bore ** 2) / 4;
  const ring = full - (Math.PI * spec.rod ** 2) / 4;
  return { advance: p * full, retract: p * ring };
}

/** Free air used by one double stroke (litres), at gauge pressure `pressureBar`. */
export function airPerCycle(pressureBar: number, spec: CylinderSpec = CYLINDER): number {
  const full = (Math.PI * spec.bore ** 2) / 4;
  const ring = full - (Math.PI * spec.rod ** 2) / 4;
  const swept = ((full + ring) * spec.stroke) / 1e6; // litres
  return swept * ((pressureBar + 1.013) / 1.013);
}
