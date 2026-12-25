/*
 * Lesson 29.6: temperature control of an electric drying oven. The PLC reads
 * the temperature, computes the heater power and drives a solid-state relay.
 * Plant: first order with dead time (gain 2 °C per % of power, time constant
 * 120 s, dead time 8 s), 25 °C around it. Controllers: on-off with
 * hysteresis, P, PI and PID in the standard (ISA) form, with the integral
 * clamped so it does not wind up. Pure.
 */

export type Mode = 'liga-desliga' | 'P' | 'PI' | 'PID';

export interface Tuning {
  mode: Mode;
  /** Proportional gain (% of power per °C of error). */
  kp: number;
  /** Integral time (s). */
  ti: number;
  /** Derivative time (s). */
  td: number;
  /** Half of the on-off band (°C). */
  hysteresis: number;
}

export const OVEN = { gain: 2, tau: 120, deadTime: 8, ambient: 25 };
export const SETPOINT = 150;
export const DT = 0.5;
export const DURATION = 900;
/** At this time the door opens for 60 s: heat loss as if 15 % of power were missing. */
export const DOOR_AT = 600;
export const DOOR_FOR = 60;
export const DOOR_LOSS = 15;

export const DEFAULT_TUNING: Tuning = { mode: 'PI', kp: 3, ti: 60, td: 0, hysteresis: 2 };

export interface Sample {
  t: number;
  pv: number;
  mv: number;
}

export interface Result {
  samples: Sample[];
  /** Highest temperature above the setpoint before the door opens (°C). */
  overshoot: number;
  /** Error at the end of the first part (just before the door), setpoint − temperature (°C). */
  offset: number;
  /** First time the temperature stays within ±2 °C until the door opens (s), or undefined. */
  settling: number | undefined;
  /** Peak to peak in the last 200 s before the door (°C). */
  ripple: number;
}

export function simulate(tuning: Tuning, setpoint = SETPOINT): Result {
  const delay = Math.round(OVEN.deadTime / DT);
  const queue: number[] = Array.from({ length: delay }, () => 0);
  let pv = OVEN.ambient;
  let integral = 0;
  let previous = pv;
  let heating = false;
  const samples: Sample[] = [];
  for (let t = 0; t <= DURATION + 1e-9; t += DT) {
    const error = setpoint - pv;
    let mv: number;
    if (tuning.mode === 'liga-desliga') {
      if (pv < setpoint - tuning.hysteresis) heating = true;
      else if (pv > setpoint + tuning.hysteresis) heating = false;
      mv = heating ? 100 : 0;
    } else {
      const p = tuning.kp * error;
      // Derivative on the measurement: a setpoint change does not kick the output.
      const d = tuning.mode === 'PID' ? (-tuning.kp * tuning.td * (pv - previous)) / DT : 0;
      const raw = p + integral + d;
      mv = Math.min(100, Math.max(0, raw));
      if (tuning.mode !== 'P' && tuning.ti > 0) {
        const next = integral + (tuning.kp * DT * error) / tuning.ti;
        // Anti-windup: only integrate while the output is not stuck at a limit
        // in the same direction as the error.
        const stuck = (raw >= 100 && error > 0) || (raw <= 0 && error < 0);
        if (!stuck) integral = Math.min(100, Math.max(-100, next));
      }
    }
    previous = pv;
    samples.push({ t, pv, mv });
    queue.push(mv);
    const applied = queue.shift()!;
    const door = t >= DOOR_AT && t < DOOR_AT + DOOR_FOR ? DOOR_LOSS : 0;
    const steady = OVEN.ambient + OVEN.gain * (applied - door);
    pv += ((steady - pv) * DT) / OVEN.tau;
  }
  const before = samples.filter((s) => s.t < DOOR_AT);
  const overshoot = Math.max(0, ...before.map((s) => s.pv - setpoint));
  const offset = setpoint - before[before.length - 1]!.pv;
  let settling: number | undefined;
  for (let i = before.length - 1; i >= 0; i--) {
    if (Math.abs(before[i]!.pv - setpoint) > 2) break;
    settling = before[i]!.t;
  }
  const tail = before.filter((s) => s.t >= DOOR_AT - 200).map((s) => s.pv);
  return { samples, overshoot, offset, settling, ripple: Math.max(...tail) - Math.min(...tail) };
}

/** Power the oven needs to hold a temperature, in % (the "bias" of a P controller). */
export const holdingPower = (temperature: number) => (temperature - OVEN.ambient) / OVEN.gain;
