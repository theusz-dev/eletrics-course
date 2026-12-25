/**
 * Pure models behind the widgets of lessons 26.1, 26.3, 26.5 and 26.8:
 * energy budget, encoder, wheel speed control and a two-joint arm. Each is
 * small, typical rather than any maker's datasheet, and unit-tested in
 * modelos.test.ts against the numbers the lessons quote.
 */

// ---------------------------------------------------------------------------
// 26.1 Energy budget

export interface BatteryOption {
  id: string;
  label: string;
  /** Nominal voltage (V). */
  voltage: number;
  /** Capacity (mAh). */
  capacity: number;
  /** Largest current it delivers without sagging badly (A). */
  maxCurrent: number;
}

export const BATTERIES: BatteryOption[] = [
  {
    id: 'aa-nimh',
    label: '4 pilhas AA recarregáveis (NiMH)',
    voltage: 4.8,
    capacity: 2000,
    maxCurrent: 4,
  },
  { id: '9v', label: 'Bateria de 9 V comum', voltage: 9, capacity: 500, maxCurrent: 0.3 },
  {
    id: 'li-2s',
    label: '2 células de lítio 18650 em série (2S)',
    voltage: 7.4,
    capacity: 2500,
    maxCurrent: 8,
  },
];

export interface Loads {
  /** Average current of each of the two drive motors (A). */
  motor: number;
  /** Microcontroller board (A). */
  board: number;
  /** Five line sensors with their infrared LEDs (A). */
  sensors: number;
  /** Servos or other extras (A). */
  extras: number;
}

/** Share of the label capacity that is really usable before the voltage drops too far. */
export const USABLE = 0.8;

export function energyBudget(battery: BatteryOption, loads: Loads) {
  const total = 2 * loads.motor + loads.board + loads.sensors + loads.extras;
  const hours = total > 0 ? ((battery.capacity / 1000) * USABLE) / total : Infinity;
  return {
    total,
    minutes: hours * 60,
    /** Starting both motors draws several times the running current. */
    peak: 2 * loads.motor * 4 + loads.board + loads.sensors + loads.extras,
    tooWeak: 2 * loads.motor * 4 + loads.board + loads.sensors > battery.maxCurrent,
  };
}

// ---------------------------------------------------------------------------
// 26.3 Encoder

export interface EncoderSpec {
  /** Slots in the disc (pulses per revolution of one channel). */
  slots: number;
  /** Wheel diameter (m). */
  wheel: number;
}

export const ENCODER: EncoderSpec = { slots: 20, wheel: 0.065 };

/**
 * Levels of the two channels at wheel angle `turns` (revolutions). Channel
 * B is a quarter of a slot behind A: that offset is what tells the direction.
 */
export function quadrature(turns: number, spec: EncoderSpec = ENCODER): { a: boolean; b: boolean } {
  const phase = (((turns * spec.slots) % 1) + 1) % 1;
  return { a: phase < 0.5, b: (phase + 0.75) % 1 < 0.5 };
}

/** Counts with ×4 decoding between two readings: +1 or −1 per edge, 0 when nothing changed. */
export function quadratureStep(
  prev: { a: boolean; b: boolean },
  next: { a: boolean; b: boolean },
): number {
  const code = (s: { a: boolean; b: boolean }) => (s.a ? 2 : 0) + (s.a !== s.b ? 1 : 0);
  // Turning forwards, A leads B and the code runs 0 → 3 → 2 → 1 → 0.
  const d = (code(next) - code(prev) + 4) % 4;
  return d === 3 ? 1 : d === 1 ? -1 : 0;
}

/** Distance (m) for a count with ×4 decoding. */
export function encoderDistance(count: number, spec: EncoderSpec = ENCODER): number {
  return (count / (4 * spec.slots)) * Math.PI * spec.wheel;
}

// ---------------------------------------------------------------------------
// 26.5 Wheel speed control

export interface PidGains {
  /** % of PWM per rpm of error. */
  kp: number;
  /** % of PWM per (rpm · s) of accumulated error. */
  ki: number;
  /** % of PWM per (rpm/s) of error change. */
  kd: number;
}

export interface WheelRun {
  t: number[];
  /** Speed the encoder measures (rpm). */
  measured: number[];
  /** Real speed of the wheel (rpm). */
  speed: number[];
  pwm: number[];
  setpoint: number;
}

export const WHEEL = {
  /** Wheel speed at 100 % PWM without load (rpm). */
  maxRpm: 110,
  /** Time constant of motor, gearbox and robot (s). */
  tau: 0.15,
  /** Control loop period (s). */
  loop: 0.02,
  /** Encoder pulses per wheel revolution (×4 decoding of a 12-slot disc on the motor, 1:48). */
  ppr: 4 * 12 * 48,
  /** Speed lost to the ramp at full load (rpm at 100 % PWM). */
  ramp: 30,
  /** Time the robot reaches the ramp (s). */
  rampAt: 2,
  setpoint: 60,
  duration: 4,
};

/**
 * Wheel speed under control for `duration` s: setpoint 60 rpm from rest,
 * a ramp at 2 s that slows the wheel, encoder measurement by counting
 * pulses in each 20 ms loop (so the measurement comes in steps). `onOff`
 * switches to a plain on/off controller with ±3 rpm of hysteresis.
 */
export function wheelRun(gains: PidGains, onOff = false, w = WHEEL): WheelRun {
  const dt = 0.001;
  const out: WheelRun = { t: [], measured: [], speed: [], pwm: [], setpoint: w.setpoint };
  let speed = 0;
  let angle = 0;
  let lastCount = 0;

  let integral = 0;
  let lastError = w.setpoint;
  let u = 0;
  let next = 0;
  let on = true;
  for (let t = 0; t <= w.duration + 1e-9; t += dt) {
    if (t >= next - 1e-9) {
      next += w.loop;
      const count = Math.floor(angle * w.ppr);
      const measured = ((count - lastCount) / w.ppr / w.loop) * 60;
      lastCount = count;
      const e = w.setpoint - measured;
      if (onOff) {
        if (e > 3) on = true;
        if (e < -3) on = false;
        u = on ? 1 : 0;
      } else {
        const de = (e - lastError) / w.loop;
        lastError = e;
        const raw = (gains.kp * e + gains.ki * integral + gains.kd * de) / 100;
        u = Math.min(1, Math.max(0, raw));
        // Anti-windup: stop integrating while the output is pinned.
        if (raw === u || Math.sign(e) !== Math.sign(raw - u)) integral += e * w.loop;
      }
      out.t.push(t);
      out.measured.push(measured);
      out.speed.push(speed);
      out.pwm.push(u * 100);
    }
    const load = t >= w.rampAt ? w.ramp : 0;
    const target = Math.max(0, u * w.maxRpm - load);
    speed += ((target - speed) * dt) / w.tau;
    angle += (speed / 60) * dt;
  }
  return out;
}

/** Numbers the lesson reads off a run. */
export function wheelStats(run: WheelRun) {
  const sp = run.setpoint;
  const before = run.t.map((t, i) => [t, run.speed[i]!] as const).filter(([t]) => t < WHEEL.rampAt);
  const after = run.t
    .map((t, i) => [t, run.speed[i]!] as const)
    .filter(([t]) => t > WHEEL.duration - 0.5);
  const peak = Math.max(...before.map(([, v]) => v));
  const mean = (xs: readonly (readonly [number, number])[]) =>
    xs.reduce((a, [, v]) => a + v, 0) / xs.length;
  const finalSpeed = mean(after);
  const swing = Math.max(...after.map(([, v]) => v)) - Math.min(...after.map(([, v]) => v));
  return {
    overshoot: Math.max(0, peak - sp),
    /** Speed error at the end, on the ramp (rpm). */
    finalError: sp - finalSpeed,
    /** Peak-to-peak wobble at the end (rpm). */
    swing,
    /** Steady speed just before the ramp. */
    flat: mean(before.filter(([t]) => t > WHEEL.rampAt - 0.4)),
  };
}

// ---------------------------------------------------------------------------
// 26.8 Two-joint arm

export const ARM = {
  /** Upper arm and forearm (m). */
  l1: 0.1,
  l2: 0.08,
  /** Masses (kg): upper arm, elbow servo, forearm with the gripper. */
  m1: 0.015,
  mElbow: 0.012,
  m2: 0.02,
};

export interface ServoOption {
  id: string;
  label: string;
  /** Holding torque (kg·cm), typical. */
  torque: number;
  /** Current when stalled (A), typical. */
  stall: number;
}

export const SERVOS: ServoOption[] = [
  { id: 'pequeno', label: 'Servo pequeno de 9 g (cerca de 1,5 kg·cm)', torque: 1.5, stall: 0.7 },
  {
    id: 'medio',
    label: 'Servo médio com engrenagem metálica (cerca de 10 kg·cm)',
    torque: 10,
    stall: 2.5,
  },
];

/**
 * Joint angles (rad) to reach (x, y) metres from the shoulder, elbow up;
 * null when the point is out of reach. Shoulder angle from the horizontal,
 * elbow angle relative to the upper arm.
 */
export function inverseKinematics(x: number, y: number, arm = ARM) {
  const d2 = x * x + y * y;
  const c = (d2 - arm.l1 ** 2 - arm.l2 ** 2) / (2 * arm.l1 * arm.l2);
  if (c < -1 || c > 1) return null;
  const elbow = -Math.acos(c);
  const shoulder =
    Math.atan2(y, x) - Math.atan2(arm.l2 * Math.sin(elbow), arm.l1 + arm.l2 * Math.cos(elbow));
  return { shoulder, elbow };
}

/** Elbow and tip positions for joint angles. */
export function forward(shoulder: number, elbow: number, arm = ARM) {
  const ex = arm.l1 * Math.cos(shoulder);
  const ey = arm.l1 * Math.sin(shoulder);
  return {
    elbow: [ex, ey] as const,
    tip: [
      ex + arm.l2 * Math.cos(shoulder + elbow),
      ey + arm.l2 * Math.sin(shoulder + elbow),
    ] as const,
  };
}

/**
 * Torque (kg·cm, the unit on servo labels) that gravity puts on each joint
 * holding `load` kg at the tip: each mass times its horizontal distance
 * from the joint.
 */
export function holdingTorque(shoulder: number, elbow: number, load: number, arm = ARM) {
  const { elbow: e, tip } = forward(shoulder, elbow, arm);
  const mid1 = e[0] / 2;
  const mid2 = (e[0] + tip[0]) / 2;
  const kgcm = (kg: number, m: number) => kg * Math.abs(m) * 100;
  const atShoulder =
    kgcm(arm.m1, mid1) + kgcm(arm.mElbow, e[0]) + kgcm(arm.m2, mid2) + kgcm(load, tip[0]);
  const atElbow = kgcm(arm.m2, mid2 - e[0]) + kgcm(load, tip[0] - e[0]);
  return { shoulder: atShoulder, elbow: atElbow };
}
