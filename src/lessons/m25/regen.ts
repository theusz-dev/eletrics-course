/**
 * Lesson 25.6: how much energy regenerative braking gives back. Kinetic
 * energy ½ m v², a share recovered by motor, controller and battery, and the
 * limit the BMS imposes on charging current. Unit-tested.
 */

export interface Stop {
  /** Kinetic energy before braking (J). */
  kinetic: number;
  /** Energy back in the battery (Wh). */
  recoveredWh: number;
  /** Share of the braking done by the motor (0..1); the rest is the friction brake. */
  motorShare: number;
  /** Charging current at the start of the stop (A). */
  amps: number;
}

/**
 * One stop from `kmh` to zero in `seconds`, mass `kg`, pack at `volts`.
 * `efficiency` is the round trip from wheel to battery (typical 0,6 to 0,7).
 * `maxAmps` is what the battery accepts (0 when full: the BMS refuses charge).
 */
export function brake({
  kg,
  kmh,
  seconds,
  volts,
  efficiency = 0.65,
  maxAmps,
}: {
  kg: number;
  kmh: number;
  seconds: number;
  volts: number;
  efficiency?: number;
  maxAmps: number;
}): Stop {
  const v = kmh / 3.6;
  const kinetic = 0.5 * kg * v * v;
  // Constant deceleration: braking power falls from its peak to zero, average half.
  const peakWatts = (2 * kinetic) / seconds;
  const wantedAmps = (peakWatts * efficiency) / volts;
  const share = wantedAmps <= 0 ? 0 : Math.min(1, maxAmps / wantedAmps);
  const recovered = (kinetic * efficiency * share) / 3600;
  return {
    kinetic,
    recoveredWh: recovered,
    motorShare: share,
    amps: Math.min(wantedAmps, maxAmps),
  };
}

/** Energy to climb `meters` with `kg` (Wh), before losses. */
export const climbWh = (kg: number, meters: number) => (kg * 9.81 * meters) / 3600;

/** Energy recovered going down the same hill at constant speed (Wh). */
export const descentWh = (kg: number, meters: number, efficiency = 0.65) =>
  climbWh(kg, meters) * efficiency;
