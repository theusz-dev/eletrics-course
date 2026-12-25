/** The values lessons 26.1, 26.2, 26.3, 26.5, 26.7, 26.8 and 26.9 quote. */
import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import driver from './driver-e-motor.circuit';
import reset from './reset-do-motor.circuit';
import {
  BATTERIES,
  encoderDistance,
  energyBudget,
  holdingTorque,
  inverseKinematics,
  quadrature,
  quadratureStep,
  wheelRun,
  wheelStats,
} from './modelos';
import { ROBOTS, WORKSHOP_GAINS } from './oficina';
import { run } from './seguidor';

describe('26.1: energy budget', () => {
  const loads = { motor: 0.25, board: 0.05, sensors: 0.1, extras: 0 };
  it('runs about 2 h 28 min on four NiMH AA cells and about 37 min on a 9 V battery that cannot start it', () => {
    const aa = energyBudget(BATTERIES[0]!, loads);
    expect(aa.total).toBeCloseTo(0.65, 6);
    expect(aa.minutes).toBeCloseTo(148, 0);
    const nine = energyBudget(BATTERIES[1]!, loads);
    expect(nine.minutes).toBeCloseTo(37, 0);
    expect(nine.tooWeak).toBe(true);
    expect(aa.tooWeak).toBe(false);
  });
});

function motorAt(params: Record<string, boolean | number>, t = 1) {
  const sim = new Simulator(driver);
  for (const [k, v] of Object.entries(params)) {
    const [id, p] = k.split('.');
    sim.setParam(id!, p!, v);
  }
  sim.refresh();
  while (sim.t < t) sim.step();
  const r = sim.frame().readouts;
  return { v: Number(r['M1.voltage']), i: Number(r['M1.current']), rpm: Number(r['M1.rpm']) };
}

describe('26.2: old and new driver', { timeout: 60_000 }, () => {
  it('the old driver leaves about 4,3 V for the motor, the MOSFET one about 5,9 V', () => {
    const old = motorAt({}, 1.5);
    const mos = motorAt({ 'S1.closed': true }, 1.5);
    expect(old.v).toBeCloseTo(4.3, 1);
    expect(mos.v).toBeCloseTo(5.9, 1);
    expect(old.rpm).toBeCloseTo(6200, -2);
    expect(mos.rpm).toBeCloseTo(8750, -2);
  });

  it('stalled, the motor takes about 1,7 A with the old driver and 2,5 A with the new one', () => {
    expect(motorAt({ 'M1.load': 0.016 }).i).toBeCloseTo(1.7, 1);
    expect(motorAt({ 'M1.load': 0.016, 'S1.closed': true }).i).toBeCloseTo(2.5, 1);
    expect(Math.abs(motorAt({ 'M1.load': 0.016, 'S1.closed': true }).rpm)).toBeLessThan(10);
  });
});

describe('26.3: encoder', () => {
  const turn = (dir: number) => {
    let count = 0;
    let prev = quadrature(0);
    for (let i = 1; i <= 1000; i++) {
      const next = quadrature((dir * i) / 1000);
      count += quadratureStep(prev, next);
      prev = next;
    }
    return count;
  };
  it('counts 80 per turn forwards and −80 backwards, 20,4 cm per turn of the 65 mm wheel', () => {
    expect(turn(1)).toBe(80);
    expect(turn(-1)).toBe(-80);
    expect(encoderDistance(80)).toBeCloseTo(0.204, 3);
  });
});

describe('26.5: wheel speed control', () => {
  const stats = (kp: number, ki: number, kd: number, onOff = false) =>
    wheelStats(wheelRun({ kp, ki, kd }, onOff));
  it('on/off swings about 17 rpm around the target', () => {
    expect(stats(0, 0, 0, true).swing).toBeCloseTo(17, -1);
  });
  it('P alone stops near 41 rpm and drops to about 32 on the ramp', () => {
    const p = stats(2, 0, 0);
    expect(p.flat).toBeCloseTo(41, 0);
    expect(60 - p.finalError).toBeCloseTo(32, 0);
  });
  it('PI reaches 60 rpm and holds it on the ramp; too much Ki overshoots about 5 rpm', () => {
    const pi = stats(2, 10, 0);
    expect(pi.flat).toBeCloseTo(60, 0);
    expect(Math.abs(pi.finalError)).toBeLessThan(1);
    expect(stats(2, 30, 0).overshoot).toBeCloseTo(5, 0);
  });
  it('a big Kd turns the encoder steps into a wobble of a few rpm', () => {
    expect(stats(2, 10, 0.2).swing).toBeGreaterThan(3);
    expect(stats(2, 10, 0).swing).toBeLessThan(1);
  });
});

describe('26.7: the motor that resets the microcontroller', { timeout: 60_000 }, () => {
  function restarts(params: Record<string, boolean | number>) {
    const sim = new Simulator(reset);
    for (const [k, v] of Object.entries(params)) {
      const [id, p] = k.split('.');
      sim.setParam(id!, p!, v);
    }
    sim.refresh();
    while (sim.t < 0.3) sim.step();
    sim.frame();
    sim.setParam('S1', 'closed', true);
    while (sim.t < 1) sim.step();
    const f = sim.frame();
    return {
      count: Number(f.readouts['U1.reinicios']),
      minU: Math.min(...f.samples!.values.VU!),
      peak: Math.max(...f.samples!.values.IM!),
    };
  }
  it('worn cells dip to about 2,9 V when the motor starts and the chip restarts', () => {
    const r = restarts({});
    expect(r.count).toBe(1);
    expect(r.minU).toBeCloseTo(2.9, 1);
    expect(r.peak).toBeCloseTo(1.4, 1);
  });
  it('new cells only dip to about 4,3 V', () => {
    const r = restarts({ 'B1.resistance': 0.4 });
    expect(r.count).toBe(0);
    expect(r.minU).toBeCloseTo(4.3, 1);
  });
  it('the diode alone makes it worse; diode and capacitor keep about 3,9 V', () => {
    expect(restarts({ 'S2.closed': false }).count).toBe(1);
    const fixed = restarts({ 'S2.closed': false, 'S3.closed': true });
    expect(fixed.count).toBe(0);
    expect(fixed.minU).toBeCloseTo(3.9, 1);
  });
});

describe('26.8: the arm', () => {
  it('holds 50 g at 18 cm with about 1,4 kg·cm at the shoulder', () => {
    const ik = inverseKinematics(0.18, 0)!;
    expect(holdingTorque(ik.shoulder, ik.elbow, 0.05).shoulder).toBeCloseTo(1.375, 2);
  });
  it('cannot reach a point beyond 18 cm', () => {
    expect(inverseKinematics(0.2, 0.05)).toBeNull();
  });
});

describe('26.9: the workshop robots', { timeout: 60_000 }, () => {
  const healthy = run(WORKSHOP_GAINS, 25);
  const robot = (id: string) => run(WORKSHOP_GAINS, 25, ROBOTS.find((r) => r.id === id)!.faults);
  it('the healthy robot laps in about 12 s', () => {
    expect(healthy.laps[0]).toBeCloseTo(12, 0);
  });
  it('A spins off at the start, B is slow, C wobbles, D goes straight off', () => {
    const a = robot('a');
    expect(a.off && a.t < 3).toBe(true);
    expect(robot('b').laps[0]).toBeCloseTo(20, -0.5);
    expect(robot('c').wobble).toBeGreaterThan(healthy.wobble * 1.8);
    const d = robot('d');
    expect(d.off).toBe(true);
  });
});
