/**
 * 19.5: the lesson's 1 CV motor (4 poles, delta on 220 V) fed by a variable
 * voltage and frequency, from the same equivalent circuit as the simulator's
 * three-phase motor (ac-motor-3ph): reactances follow the frequency,
 * resistances do not. Used by the inverter widget and by the chart that
 * compares direct, soft-starter and inverter starts. The engine solves one
 * frequency per circuit, hence this model. Checked against the engine in
 * vf-motor.test.ts.
 */
import { REF } from '../../engine/devices/ac-motor-3ph';
import { gapImpedance } from '../../engine/models/induction';
import { implicitStep } from '../../engine/models/mechanics';

export const RATED_VOLTS = 220;
export const RATED_HZ = 60;
/** Rotor plus load inertia used in the chart and the worked examples (kg·m²). */
export const INERTIA = 0.04;
/** Load torque of the chart, the same as in lesson 19.4 (N·m). */
export const LOAD = 2;

const RPM = 30 / Math.PI;

/**
 * V/f law: voltage proportional to the frequency up to 60 Hz, rated above it
 * (the inverter cannot give more than the mains). `boost` is the fraction of
 * the rated voltage added at 0 Hz, fading to nothing at 60 Hz.
 */
export function vfVolts(hz: number, boost = 0): number {
  const k = Math.min(1, hz / RATED_HZ);
  return RATED_VOLTS * (boost + (1 - boost) * k);
}

/** Speed of the rotating field (rpm): 4 poles. */
export const syncRpm = (hz: number) => 30 * hz;

/** Torque (N·m) and line current (A) at rotor speed `rpm` with `volts` at `hz`. */
export function motorAt(rpm: number, hz: number, volts: number) {
  const x = hz / RATED_HZ;
  const eq = { r1: REF.r1, x1: REF.x1 * x, xm: REF.xm * x, r2: REF.r2, x2: REF.x2 * x };
  const sync = syncRpm(hz) / RPM;
  const gap = gapImpedance(eq, 1 - rpm / syncRpm(hz));
  const i = volts / Math.hypot(eq.r1 + gap.re, eq.x1 + gap.im);
  return { torque: (3 / sync) * i * i * gap.re, current: Math.sqrt(3) * i };
}

/** Bearings and fan of the engine's motor (N·m). */
export const friction = (rpm: number) => 0.06 + (3e-4 * Math.abs(rpm)) / RPM;

/** Breakdown (maximum) torque between standstill and the field speed, and where it happens. */
export function breakdown(hz: number, volts: number) {
  let best = { rpm: 0, torque: 0 };
  for (let k = 0; k <= 1000; k++) {
    const rpm = (k / 1000) * syncRpm(hz);
    const { torque } = motorAt(rpm, hz, volts);
    if (torque > best.torque) best = { rpm, torque };
  }
  return best;
}

/**
 * Steady running point with a constant load, once the motor has been ramped
 * up: between the breakdown speed and the field speed. `null` when the load is
 * more than the motor can hold at this frequency (it stalls).
 */
export function runningPoint(hz: number, load: number, boost = 0) {
  const volts = vfVolts(hz, boost);
  const peak = breakdown(hz, volts);
  const spare = (rpm: number) => motorAt(rpm, hz, volts).torque - load - friction(rpm);
  if (spare(peak.rpm) < 0) return null;
  let lo = peak.rpm;
  let hi = syncRpm(hz);
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (spare(mid) > 0) lo = mid;
    else hi = mid;
  }
  const rpm = (lo + hi) / 2;
  return { rpm, volts, ...motorAt(rpm, hz, volts) };
}

export type StartKind = 'direct' | 'soft' | 'inverter';
/** Ramp time of the soft-starter and of the inverter in the chart (s). */
export const RAMP = 5;
/** Initial voltage of the soft-starter, as a fraction of the rated one. */
export const SOFT_INITIAL = 0.5;
/** The inverter's output starts here (Hz) and keeps this boost. */
export const INVERTER_MIN_HZ = 1;
export const BOOST = 0.05;

export interface StartSample {
  t: number;
  rpm: number;
  current: number;
}

/** Speed and line current during a start from standstill, `seconds` long. */
export function simulateStart(kind: StartKind, seconds = 8, load = LOAD): StartSample[] {
  const dt = 0.01;
  let omega = 0;
  const out: StartSample[] = [];
  for (let n = 0; n <= Math.round(seconds / dt); n++) {
    const t = n * dt;
    const ramp = Math.min(1, t / RAMP);
    const hz = kind === 'inverter' ? Math.max(INVERTER_MIN_HZ, RATED_HZ * ramp) : RATED_HZ;
    const volts =
      kind === 'inverter'
        ? vfVolts(hz, BOOST)
        : kind === 'soft'
          ? RATED_VOLTS * (SOFT_INITIAL + (1 - SOFT_INITIAL) * ramp)
          : RATED_VOLTS;
    out.push({ t, rpm: omega * RPM, current: motorAt(omega * RPM, hz, volts).current });
    omega = implicitStep(
      omega,
      INERTIA,
      dt,
      (w) => motorAt(w * RPM, hz, volts).torque - 3e-4 * w,
      () => 0.06 + load,
      300,
    );
  }
  return out;
}

/** Kinetic energy (J) of the drive train at `rpm`. */
export const kineticEnergy = (rpm: number) => 0.5 * INERTIA * (rpm / RPM) ** 2;

/** Time to stop (s) with only the load and friction, the friction taken at the initial speed. */
export const coastTime = (rpm: number, load = LOAD) =>
  (INERTIA * (rpm / RPM)) / (load + friction(rpm));

/** Torque (N·m) the motor must brake with to stop from `rpm` in `seconds`. */
export const brakingTorque = (rpm: number, seconds: number, load = LOAD) =>
  (INERTIA * (rpm / RPM)) / seconds - load - friction(rpm);

const points = (kind: StartKind, key: 'rpm' | 'current'): [number, number][] =>
  simulateStart(kind)
    .filter((_, i) => i % 5 === 0)
    .map((s) => [s.t, s[key]]);

const LABELS: [StartKind, string][] = [
  ['direct', 'Partida direta'],
  ['soft', 'Soft-starter (rampa de 5 s)'],
  ['inverter', 'Inversor (rampa de 5 s)'],
];

export const startCurrentSeries = () =>
  LABELS.map(([kind, label]) => ({ label, unit: 'A', points: points(kind, 'current') }));
export const startSpeedSeries = () =>
  LABELS.map(([kind, label]) => ({ label, unit: 'rpm', points: points(kind, 'rpm') }));
