/**
 * Runs the line-follower model in real time for LineFollower.tsx and hands
 * React an immutable snapshot per animation frame (useSyncExternalStore).
 */
import {
  DEFAULT_GAINS,
  PISTA,
  ROBOT,
  startState,
  step,
  type Faults,
  type Gains,
  type RobotState,
} from './seguidor';

/** Seconds of error history kept for the chart. */
export const HISTORY = 4;
/** Points of the trail kept behind the robot. */
const TRAIL = 900;

export interface Sample {
  t: number;
  e: number;
}

export interface FollowerSnapshot {
  robot: Readonly<RobotState>;
  /** Trail behind the robot (mm). */
  trail: readonly [number, number][];
  history: readonly Sample[];
  gains: Gains;
  running: boolean;
  slow: boolean;
}

export class FollowerController {
  private st: RobotState = startState();
  private trail: [number, number][] = [];
  private history: Sample[] = [];
  private gains: Gains;
  private faults: Faults;
  private running = false;
  private slow = false;
  private frame = 0;
  private last = 0;
  private lastTrail = 0;
  private listeners = new Set<() => void>();
  private snapshot: FollowerSnapshot;

  constructor(gains: Partial<Gains> = {}, faults: Faults = {}) {
    this.gains = { ...DEFAULT_GAINS, ...gains };
    this.faults = faults;
    this.snapshot = this.take();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stop();
    };
  };

  getSnapshot = () => this.snapshot;

  setGains(gains: Partial<Gains>) {
    this.gains = { ...this.gains, ...gains };
    this.emit();
  }

  setSlow(slow: boolean) {
    this.slow = slow;
    this.emit();
  }

  setFaults(faults: Faults) {
    this.faults = faults;
    this.restart();
  }

  toggle() {
    if (this.running) this.stop();
    else this.start();
  }

  restart() {
    this.stop();
    this.st = startState();
    this.trail = [];
    this.history = [];
    this.lastTrail = 0;
    this.emit();
  }

  /** Advances the model by `seconds` of robot time (also used by tests). */
  advance(seconds: number) {
    const st = this.st;
    const steps = Math.round(seconds / 0.001);
    for (let i = 0; i < steps && !st.off; i++) {
      step(st, this.gains, 0.001, PISTA, ROBOT, this.faults);
      if (st.t - this.lastTrail >= 0.02) {
        this.lastTrail = st.t;
        this.trail.push([st.x * 1000, st.y * 1000]);
        if (this.trail.length > TRAIL) this.trail.shift();
        this.history.push({ t: st.t, e: st.error });
        while (this.history.length && this.history[0]!.t < st.t - HISTORY - 0.1)
          this.history.shift();
      }
    }
    if (st.off) this.stop();
    this.emit();
  }

  private start() {
    if (this.running || this.st.off || typeof requestAnimationFrame === 'undefined') return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      const elapsed = Math.min(0.05, (now - this.last) / 1000) * (this.slow ? 0.25 : 1);
      this.last = now;
      this.advance(elapsed);
      if (this.running) this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
    this.emit();
  }

  private stop() {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.emit();
  }

  private take(): FollowerSnapshot {
    return {
      robot: { ...this.st, readings: [...this.st.readings], laps: [...this.st.laps] },
      trail: [...this.trail],
      history: [...this.history],
      gains: this.gains,
      running: this.running,
      slow: this.slow,
    };
  }

  private emit() {
    this.snapshot = this.take();
    for (const l of this.listeners) l();
  }
}
