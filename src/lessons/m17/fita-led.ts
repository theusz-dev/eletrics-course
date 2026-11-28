/*
 * Lesson 17.3: size a LED strip installation. From the strip (voltage,
 * watts per metre, length), the cable from the supply (length, cross
 * section) and the PWM duty cycle of the dimmer, it gives the power, the
 * current, the supply to buy, the voltage lost in the cable and along the
 * strip, and the brightness at the far end.
 *
 * Assumptions, all typical and said so in the lesson:
 * - Each strip segment is a few LEDs in series with a resistor: 3 LEDs
 *   (about 9 V) on 12 V strips, 6 (about 18 V) on 24 V strips. The segment
 *   current, and so its brightness, follows (V − V_LEDs) / R.
 * - The copper rails of the strip have about 0,1 Ω per metre (out and back
 *   together); with the load spread evenly, the drop to the far end is
 *   I × r × L / 2.
 * - The supply is sized with 20 % margin, rounded up to a common size.
 * - A dimmer segment draws less current, which shrinks the drops: the
 *   current is solved together with the brightness (a few fixed-point
 *   rounds, starting from the nominal current).
 */

export const COPPER = 0.0172; // Ω·mm²/m
export const RAIL_OHMS_PER_M = 0.1;
export const MARGIN = 1.2;

export const SUPPLIES: Record<12 | 24, number[]> = {
  12: [24, 36, 60, 100, 150, 200, 250, 360, 500],
  24: [36, 60, 100, 150, 200, 250, 360, 500, 600],
};

/** Forward voltage of the LEDs in one segment (V). */
export const LED_STRING: Record<12 | 24, number> = { 12: 9, 24: 18 };

export interface StripSetup {
  voltage: 12 | 24;
  wattsPerMeter: number;
  length: number;
  cableLength: number;
  /** Cross section of each cable conductor (mm²). */
  cableSection: number;
  /** PWM duty cycle, 0 to 1. */
  duty: number;
  /** Feed the strip at both ends (halves the drop along it). */
  bothEnds: boolean;
}

export interface StripResult {
  power: number;
  current: number;
  supply: number | null;
  cableOhms: number;
  cableDrop: number;
  stripDrop: number;
  startVoltage: number;
  endVoltage: number;
  /** Brightness of the first and the farthest segment, 0 to 1 (at 100 % duty). */
  startBrightness: number;
  endBrightness: number;
  /** Average power with the dimmer (W). */
  dimmedPower: number;
}

function brightness(v: number, nominal: 12 | 24): number {
  const vf = LED_STRING[nominal];
  return Math.max(0, Math.min(1, (v - vf) / (nominal - vf)));
}

export function size(s: StripSetup): StripResult {
  const power = s.wattsPerMeter * s.length;
  const nominalCurrent = power / s.voltage;
  const needed = power * MARGIN;
  const supply = SUPPLIES[s.voltage].find((w) => w >= needed) ?? null;
  const cableOhms = (2 * COPPER * s.cableLength) / s.cableSection;
  const fedLength = s.bothEnds ? s.length / 2 : s.length;
  let current = nominalCurrent;
  let cableDrop = 0;
  let stripDrop = 0;
  let startVoltage = s.voltage;
  let endVoltage = s.voltage;
  for (let i = 0; i < 40; i++) {
    cableDrop = current * cableOhms;
    const fedCurrent = s.bothEnds ? current / 2 : current;
    stripDrop = (fedCurrent * RAIL_OHMS_PER_M * fedLength) / 2;
    startVoltage = s.voltage - cableDrop;
    endVoltage = startVoltage - stripDrop;
    // Segments along the strip see voltages between the two ends; their
    // average brightness scales the current (damped to converge).
    const avg = (brightness(startVoltage, s.voltage) + brightness(endVoltage, s.voltage)) / 2;
    current = 0.5 * current + 0.5 * nominalCurrent * avg;
  }
  return {
    power,
    current,
    supply,
    cableOhms,
    cableDrop,
    stripDrop,
    startVoltage,
    endVoltage,
    startBrightness: brightness(startVoltage, s.voltage),
    endBrightness: brightness(endVoltage, s.voltage),
    dimmedPower: power * s.duty,
  };
}
