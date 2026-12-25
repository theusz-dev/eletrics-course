/**
 * Lesson 25.7: what the wallbox tells the car on the control pilot (CP) and
 * what the car takes. Duty cycle to current as in IEC 61851-1; charging
 * power limited by the on-board charger. Unit-tested.
 */

/** Maximum current the station announces with a PWM of `duty` (0..1). */
export function dutyToAmps(duty: number): number | null {
  const d = duty * 100;
  if (d < 8 || d > 97) return null; // not a current offer
  if (d < 10) return 6;
  if (d <= 85) return d * 0.6;
  return Math.min(80, (d - 64) * 2.5);
}

/** Duty cycle the station uses to offer `amps` (6 to 51 A range). */
export const ampsToDuty = (amps: number) => amps / 0.6 / 100;

export type PilotState = 'A' | 'B' | 'C';

export const STATES: Record<PilotState, { volts: number; text: string }> = {
  A: { volts: 12, text: 'Cabo solto: nada ligado' },
  B: { volts: 9, text: 'Carro ligado, esperando' },
  C: { volts: 6, text: 'Carro pedindo carga: a estação fecha o contator' },
};

/** Type 2 plug: resistor between PP and earth and the current the cable carries. */
export const CABLE_CODES: readonly (readonly [number, number])[] = [
  [1500, 13],
  [680, 20],
  [220, 32],
  [100, 63],
];

export interface Session {
  /** Current actually drawn (A). */
  amps: number;
  /** Power at the plug (kW). */
  kw: number;
  /** What limits the current. */
  limit: 'estacao' | 'cabo' | 'carro';
  /** Hours to add `kwh` to the battery. */
  hours: number;
}

/**
 * The car takes the smallest of the station offer, the cable rating and its
 * on-board charger (`onboardKw` per the number of phases), with 90 % efficiency.
 */
export function session({
  duty,
  cableAmps,
  onboardKw,
  phases,
  volts = 220,
  kwh,
}: {
  duty: number;
  cableAmps: number;
  onboardKw: number;
  phases: 1 | 3;
  volts?: number;
  kwh: number;
}): Session {
  const offer = dutyToAmps(duty) ?? 0;
  const carAmps = (onboardKw * 1000) / (volts * phases);
  const amps = Math.min(offer, cableAmps, carAmps);
  const limit = amps === offer ? 'estacao' : amps === cableAmps ? 'cabo' : 'carro';
  const kw = (amps * volts * phases) / 1000;
  return { amps, kw, limit, hours: kw > 0 ? kwh / (kw * 0.9) : Infinity };
}
