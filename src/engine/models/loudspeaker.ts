/**
 * Moving-coil loudspeaker (Thiele-Small small-signal model): the voice coil
 * (Re, Le) in a magnet of force factor Bl drives a cone with mass, suspension
 * and losses. The same equations serve the device (engine) and the listening
 * render (src/circuit/listen), which turns the coil current into sound.
 */

/** Density of air at 25 °C (kg/m³). */
const AIR_DENSITY = 1.18;
/** Reference sound pressure, 0 dB SPL (Pa). */
export const P_REF = 20e-6;

/**
 * Fixed parts of a typical 4-inch full-range driver, referred to its 8 Ω
 * version. Not a manufacturer's part: chosen to give about 86 dB with 1 W at 1 m.
 */
const MOVING_MASS = 0.004;
const CONE_AREA = 0.0055;
const Q_MECHANICAL = 4;
const RE_FRACTION = 0.85;
const BL_8 = 4.5;
const LE_8 = 0.3e-3;

export interface SpeakerSpec {
  /** Voice coil resistance (Ω), below the nominal impedance. */
  re: number;
  /** Voice coil inductance (H). */
  le: number;
  /** Force factor (N/A). */
  bl: number;
  /** Moving mass (kg). */
  mass: number;
  /** Suspension compliance (m/N). */
  compliance: number;
  /** Mechanical losses (N·s/m). */
  losses: number;
}

/** Physical parameters from the ones printed on a loudspeaker. */
export function speakerSpec(impedance: number, resonance: number): SpeakerSpec {
  const w0 = 2 * Math.PI * resonance;
  return {
    re: RE_FRACTION * impedance,
    le: (LE_8 * impedance) / 8,
    // Same cone and magnet, more turns: Bl grows with the square root of the impedance.
    bl: BL_8 * Math.sqrt(impedance / 8),
    mass: MOVING_MASS,
    compliance: 1 / (w0 * w0 * MOVING_MASS),
    losses: (w0 * MOVING_MASS) / Q_MECHANICAL,
  };
}

/** Impedance at an angular frequency, as [real, imaginary] (Ω). */
export function speakerImpedance(s: SpeakerSpec, omega: number): [number, number] {
  if (omega === 0) return [s.re, 0];
  const xm = omega * s.mass - 1 / (omega * s.compliance);
  const d = s.losses * s.losses + xm * xm;
  return [s.re + (s.bl * s.bl * s.losses) / d, omega * s.le - (s.bl * s.bl * xm) / d];
}

/** Sound pressure at 1 m from the cone acceleration, radiating into half space (Pa). */
export function pressureAt1m(acceleration: number): number {
  return (AIR_DENSITY * CONE_AREA * acceleration) / (2 * Math.PI);
}

/** Sound pressure level of an RMS pressure (dB SPL). */
export function splOf(pressureRms: number): number {
  return 20 * Math.log10(Math.max(pressureRms, 1e-9) / P_REF);
}

/**
 * Sound pressure at 1 m produced by a coil current sampled every `dt`:
 * integrates the cone (trapezoidal rule) from rest.
 */
export function pressureFromCurrent(current: ArrayLike<number>, dt: number, s: SpeakerSpec) {
  const out = new Float32Array(current.length);
  const h = dt / 2;
  let u = 0;
  let x = 0;
  let a = 0;
  for (let k = 0; k < current.length; k++) {
    // u = u0 + h(a0 + a), x = x0 + h(u0 + u), a = (Bl·i − losses·u − x/C)/M
    const uh = u + h * a;
    const xh = x + h * u;
    const next =
      (s.bl * current[k]! - s.losses * uh - (xh + h * uh) / s.compliance) /
      (s.mass + h * s.losses + (h * h) / s.compliance);
    u = uh + h * next;
    x = xh + h * u;
    a = next;
    out[k] = pressureAt1m(a);
  }
  return out;
}
