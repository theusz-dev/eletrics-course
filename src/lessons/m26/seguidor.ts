/**
 * Line-follower robot seen from above (lessons 26.6 and 26.9): two driven
 * wheels with gear motors, a bar of reflective sensors in front and a
 * PD/PID controller running at a fixed loop rate, on a closed track made of
 * black electrical tape on a white floor. Units: metres, seconds, radians;
 * the controller works in millimetres and percent of PWM, as the code on a
 * real robot usually does.
 */

export type Point = [number, number];

export interface Track {
  /** Closed centre line, evenly spaced points (m). */
  points: Point[];
  /** Arc length at each point (m); `length` is the full lap. */
  s: number[];
  length: number;
  /** Width of the tape (m). */
  width: number;
}

export interface RobotSpec {
  /** Distance between the wheels (m). */
  wheelBase: number;
  /** Speed of a wheel at 100 % PWM with a full battery (m/s). */
  vMax: number;
  /**
   * Time constant of the wheel speed (s): the motor, the gearbox and the
   * robot's own mass and turning inertia together.
   */
  tau: number;
  /** Distance from the axle to the sensor bar (m). */
  lookahead: number;
  /** Number of sensors and their spacing (m). */
  sensors: number;
  spacing: number;
  /** Radius of the floor spot each sensor sees (m). */
  spot: number;
  /** Control loop period (s). */
  loop: number;
}

export const ROBOT: RobotSpec = {
  wheelBase: 0.13,
  vMax: 0.65,
  tau: 0.2,
  lookahead: 0.05,
  sensors: 5,
  spacing: 0.015,
  spot: 0.004,
  loop: 0.01,
};

export interface Gains {
  /** Percent of PWM per millimetre of error. */
  kp: number;
  /** Percent of PWM per (millimetre per second) of error change. */
  kd: number;
  /** Percent of PWM per (millimetre · second) of accumulated error. */
  ki: number;
  /** Speed of both wheels on a straight line (percent of PWM). */
  base: number;
}

export const DEFAULT_GAINS: Gains = { kp: 2, kd: 0, ki: 0, base: 40 };

/** Faults the workshop (26.9) plants in the robot. */
export interface Faults {
  /** The left motor wires are swapped. */
  leftReversed?: boolean;
  /** Battery voltage as a share of the full charge (1 = full). */
  battery?: number;
  /** Threshold the code uses to tell black from white (0 to 1 of the reading). */
  threshold?: number;
  /** One sensor that always reads white (index). */
  deadSensor?: number;
  /** The sensor bar is too high: readings lose contrast (1 = normal). */
  contrast?: number;
  /** Right motor weaker than the left (share of the left one's speed). */
  rightMotor?: number;
}

/** Builds an evenly spaced closed track from control points (m), smoothed. */
export function makeTrack(control: Point[], width = 0.019, step = 0.004): Track {
  // Closed Catmull-Rom through the control points.
  const dense: Point[] = [];
  const n = control.length;
  for (let i = 0; i < n; i++) {
    const p0 = control[(i - 1 + n) % n]!;
    const p1 = control[i]!;
    const p2 = control[(i + 1) % n]!;
    const p3 = control[(i + 2) % n]!;
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) =>
        0.5 *
        (2 * b +
          (-a + cc) * t +
          (2 * a - 5 * b + 4 * cc - d) * t2 +
          (-a + 3 * b - 3 * cc + d) * t3);
      dense.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  // Resample at an even step.
  const points: Point[] = [dense[0]!];
  const s: number[] = [0];
  let carry = 0;
  let total = 0;
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1]!;
    const b = dense[i % dense.length]!;
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let pos = step - carry;
    while (pos <= seg) {
      const u = pos / seg;
      points.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
      total += step;
      s.push(total);
      pos += step;
    }
    carry = seg - (pos - step);
  }
  const last = points[points.length - 1]!;
  if (Math.hypot(last[0] - points[0]![0], last[1] - points[0]![1]) < step / 2) {
    points.pop();
    s.pop();
  }
  const end = points[points.length - 1]!;
  const length = s[s.length - 1]! + Math.hypot(points[0]![0] - end[0], points[0]![1] - end[1]);
  return { points, s, length, width };
}

/**
 * The lesson track, about 1,8 × 1,0 m: a long straight, a wide curve, an
 * S and one tight hairpin, about 4 cm in radius at its tip.
 */
export const PISTA = makeTrack([
  [-0.7, -0.45],
  [0.2, -0.47],
  [0.7, -0.38],
  [0.85, -0.05],
  [0.65, 0.25],
  [0.3, 0.2],
  [0.05, 0.42],
  [-0.25, 0.47],
  [-0.45, 0.2],
  [-0.62, 0.42],
  [-0.88, 0.3],
  [-0.9, -0.2],
]);

export interface Nearest {
  index: number;
  /** Signed distance from the centre line (m), positive to the right of the travel direction. */
  offset: number;
  s: number;
}

/** Nearest point of the track to `p`, searching around `hint` (or everywhere). */
export function nearest(track: Track, p: Point, hint?: number): Nearest {
  const pts = track.points;
  const n = pts.length;
  let best = -1;
  let bestD = Infinity;
  const scan = (i: number) => {
    const q = pts[((i % n) + n) % n]!;
    const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = ((i % n) + n) % n;
    }
  };
  if (hint === undefined) for (let i = 0; i < n; i++) scan(i);
  else for (let i = hint - 60; i <= hint + 60; i++) scan(i);
  // Refine on the two segments around the best point.
  const a = pts[best]!;
  const b = pts[(best + 1) % n]!;
  const tx = b[0] - a[0];
  const ty = b[1] - a[1];
  const len = Math.hypot(tx, ty) || 1;
  const along = ((p[0] - a[0]) * tx + (p[1] - a[1]) * ty) / len;
  // Right of the travel direction, with y growing down on screen: (−ty, tx).
  const offset = ((p[0] - a[0]) * -ty + (p[1] - a[1]) * tx) / len;
  return { index: best, offset, s: track.s[best]! + Math.max(0, Math.min(len, along)) };
}

/** Share of a sensor's spot that falls on the tape, for a spot centred `offset` m from the line. */
export function tapeCoverage(offset: number, width: number, spot: number): number {
  const edge = width / 2 - Math.abs(offset);
  return Math.min(1, Math.max(0, (edge + spot) / (2 * spot)));
}

export interface RobotState {
  x: number;
  y: number;
  /** Heading (rad), 0 = +x. */
  heading: number;
  vl: number;
  vr: number;
  t: number;
  /** Commands (−1…1) the controller holds until the next loop. */
  cmdL: number;
  cmdR: number;
  nextLoop: number;
  /** Controller memory. */
  lastError: number;
  integral: number;
  /** Error seen by the controller (mm) and the sensor readings (0 white … 1 black). */
  error: number;
  readings: number[];
  lost: boolean;
  lostFor: number;
  /** Progress along the track. */
  hint: number;
  s: number;
  lapStart: number;
  laps: number[];
  /** Largest distance of the axle from the line in the current lap (m). */
  worst: number;
  off: boolean;
  /** Pseudo-random state for the sensor noise. */
  seed: number;
}

/** Starting pose: on the line, at its first point, facing along it. */
export function startState(track: Track = PISTA): RobotState {
  const a = track.points[0]!;
  const b = track.points[4]!;
  return {
    x: a[0],
    y: a[1],
    heading: Math.atan2(b[1] - a[1], b[0] - a[0]),
    vl: 0,
    vr: 0,
    t: 0,
    cmdL: 0,
    cmdR: 0,
    nextLoop: 0,
    lastError: 0,
    integral: 0,
    error: 0,
    readings: [],
    lost: false,
    lostFor: 0,
    hint: 0,
    s: 0,
    lapStart: 0,
    laps: [],
    worst: 0,
    off: false,
    seed: 12345,
  };
}

/** Position of sensor `i` on the floor. */
export function sensorPoint(st: RobotState, i: number, spec: RobotSpec = ROBOT): Point {
  const lateral = (i - (spec.sensors - 1) / 2) * spec.spacing;
  const c = Math.cos(st.heading);
  const s = Math.sin(st.heading);
  // Right of the heading, with y growing down on screen: (−sin, cos).
  return [st.x + c * spec.lookahead - s * lateral, st.y + s * spec.lookahead + c * lateral];
}

function noise(st: RobotState): number {
  st.seed = (st.seed * 1664525 + 1013904223) >>> 0;
  return st.seed / 2 ** 32 - 0.5;
}

/** Reads the bar: 0 is white, 1 is black, with a little noise. */
export function readSensors(
  st: RobotState,
  track: Track,
  spec: RobotSpec,
  faults: Faults,
): number[] {
  const contrast = faults.contrast ?? 1;
  const out: number[] = [];
  for (let i = 0; i < spec.sensors; i++) {
    if (faults.deadSensor === i) {
      out.push(0.02);
      continue;
    }
    const p = sensorPoint(st, i, spec);
    const near = nearest(track, p, st.hint);
    const black = tapeCoverage(near.offset, track.width, spec.spot);
    const v = 0.5 + (black - 0.5) * contrast + 0.03 * noise(st);
    out.push(Math.min(1, Math.max(0, v)));
  }
  return out;
}

/**
 * Line position under the bar (mm, positive to the right) from the
 * readings: a weighted average of the sensor positions, the usual code on
 * these robots. Returns null when no sensor passes the threshold.
 */
export function linePosition(
  readings: number[],
  spec: RobotSpec = ROBOT,
  threshold = 0.3,
): number | null {
  let sum = 0;
  let weighted = 0;
  readings.forEach((r, i) => {
    const w = r > threshold ? r : 0;
    sum += w;
    weighted += w * (i - (spec.sensors - 1) / 2) * spec.spacing * 1000;
  });
  return sum > 0 ? weighted / sum : null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Advances the robot by `dt` (s), running the controller on its own loop period. */
export function step(
  st: RobotState,
  gains: Gains,
  dt: number,
  track: Track = PISTA,
  spec: RobotSpec = ROBOT,
  faults: Faults = {},
): void {
  if (st.off) return;
  if (st.t >= st.nextLoop) {
    st.nextLoop += spec.loop;
    st.readings = readSensors(st, track, spec, faults);
    const pos = linePosition(st.readings, spec, faults.threshold ?? 0.3);
    const edge = ((spec.sensors - 1) / 2) * spec.spacing * 1000 + 10;
    let e: number;
    if (pos === null) {
      // Line lost: keep turning towards the side where it was last seen.
      st.lost = true;
      e = st.lastError >= 0 ? edge : -edge;
    } else {
      st.lost = false;
      e = pos;
    }
    const de = (e - st.lastError) / spec.loop;
    st.integral = clamp(st.integral + e * spec.loop, -200, 200);
    st.lastError = e;
    st.error = e;
    const corr = (gains.kp * e + gains.kd * de + gains.ki * st.integral) / 100;
    const base = gains.base / 100;
    // Line to the right: speed up the left wheel to turn right.
    st.cmdL = clamp(base + corr, -1, 1);
    st.cmdR = clamp(base - corr, -1, 1);
  }
  const battery = faults.battery ?? 1;
  const targetL = st.cmdL * spec.vMax * battery * (faults.leftReversed ? -1 : 1);
  const targetR = st.cmdR * spec.vMax * battery * (faults.rightMotor ?? 1);
  // Gear motors do not move below a minimum PWM (static friction).
  const dead = 0.08 * spec.vMax;
  const drive = (target: number) => (Math.abs(target) < dead ? 0 : target);
  const k = 1 - Math.exp(-dt / spec.tau);
  st.vl += (drive(targetL) - st.vl) * k;
  st.vr += (drive(targetR) - st.vr) * k;
  const v = (st.vl + st.vr) / 2;
  const w = (st.vl - st.vr) / spec.wheelBase;
  st.heading += w * dt;
  st.x += v * Math.cos(st.heading) * dt;
  st.y += v * Math.sin(st.heading) * dt;
  st.t += dt;

  const near = nearest(track, [st.x, st.y], st.hint);
  // Count progress only forwards and without jumps (no shortcut across the track).
  const ds = near.s - st.s;
  const wrapped = ds < -track.length / 2 ? ds + track.length : ds;
  if (Math.abs(wrapped) < 0.1) {
    st.hint = near.index;
    st.s = near.s;
    if (ds < -track.length / 2 && st.t - st.lapStart > 1) {
      st.laps.push(st.t - st.lapStart);
      st.lapStart = st.t;
      st.worst = 0;
    }
  }
  st.worst = Math.max(st.worst, Math.abs(near.offset));
  st.lostFor = st.lost ? st.lostFor + dt : 0;
  if (Math.abs(near.offset) > 0.15 || (st.lostFor > 1.5 && Math.abs(near.offset) > 0.06)) {
    st.off = true;
  }
}

export interface RunResult {
  laps: number[];
  off: boolean;
  /** Time spent before leaving the track, or the whole run. */
  t: number;
  /** Largest distance of the axle from the line (m). */
  worst: number;
  /** Standard deviation of the error over the run (mm): how much it zigzags. */
  wobble: number;
}

/** Runs the robot for `duration` s (for the tests and the workshop). */
export function run(
  gains: Gains,
  duration: number,
  faults: Faults = {},
  track: Track = PISTA,
  spec: RobotSpec = ROBOT,
): RunResult {
  const st = startState(track);
  const dt = 0.001;
  let worst = 0;
  let sum = 0;
  let sq = 0;
  let count = 0;
  while (st.t < duration && !st.off) {
    step(st, gains, dt, track, spec, faults);
    worst = Math.max(worst, st.worst);
    if (st.t > 0.5) {
      sum += st.error;
      sq += st.error * st.error;
      count++;
    }
  }
  const mean = count ? sum / count : 0;
  return {
    laps: st.laps,
    off: st.off,
    t: st.t,
    worst,
    wobble: count ? Math.sqrt(Math.max(0, sq / count - mean * mean)) : 0,
  };
}
