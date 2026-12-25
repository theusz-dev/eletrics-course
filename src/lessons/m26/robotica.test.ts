/** The values lessons 26.4 and 26.6 quote, checked on the models themselves. */
import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import { distanceFactor } from '../../engine/devices/reflective-sensor';
import sensor from './sensor-de-linha.circuit';
import { PISTA, linePosition, makeTrack, nearest, run, startState, tapeCoverage } from './seguidor';
import { FollowerController } from './seguidor-controller';

function readSensor(params: Record<string, number>) {
  const sim = new Simulator(sensor);
  for (const [k, v] of Object.entries(params)) sim.setParam('S1', k, v);
  sim.refresh();
  const f = sim.frame();
  return {
    vs: Number(f.readouts['S1.vce']),
    led: Number(f.readouts['L1.brightness']),
    iled: Number(f.readouts['S1.ledCurrent']),
  };
}

describe('26.4: one channel of the line sensor', () => {
  it('drives the infrared LED with about 17 mA', () => {
    expect(readSensor({}).iled).toBeCloseTo(0.017, 3);
  });

  it('sits near 0 V over white and near 4 V over black at 3 mm', () => {
    const white = readSensor({ reflectance: 0.9 });
    const black = readSensor({ reflectance: 0.05 });
    expect(white.vs).toBeLessThan(0.2);
    expect(black.vs).toBeCloseTo(4, 0);
    expect(white.led).toBeLessThan(0.05);
    expect(black.led).toBeGreaterThan(0.3);
  });

  it('dark wood reads about 1,1 V and gray saturates like white', () => {
    expect(readSensor({ reflectance: 0.2 }).vs).toBeCloseTo(1.1, 1);
    expect(readSensor({ reflectance: 0.45 }).vs).toBeLessThan(0.2);
  });

  it('loses contrast at 10 mm: white about 2,5 V, gray about 3,7 V (read as line)', () => {
    const white = readSensor({ reflectance: 0.9, distance: 10 });
    const gray = readSensor({ reflectance: 0.45, distance: 10 });
    expect(white.vs).toBeCloseTo(2.5, 0);
    expect(gray.vs).toBeCloseTo(3.7, 0);
    expect(gray.led).toBeGreaterThan(0.3);
  });

  it('is blinded by direct sun: black tape reads as white', () => {
    const sun = readSensor({ reflectance: 0.05, ambient: 0.003 });
    expect(sun.vs).toBeLessThan(0.2);
    expect(sun.led).toBeLessThan(0.05);
  });

  it('peaks at 2,5 mm and falls with distance', () => {
    expect(distanceFactor(2.5)).toBeCloseTo(1, 6);
    expect(distanceFactor(1)).toBeLessThan(0.5);
    expect(distanceFactor(10)).toBeLessThan(0.15);
  });
});

describe('the track and the sensor bar', () => {
  it('is a closed track of about 5 m', () => {
    expect(PISTA.length).toBeCloseTo(5, 0);
  });

  it('measures the offset positive to the right of the travel direction', () => {
    // A straight track along +x: on screen (y down), right is +y.
    const track = makeTrack([
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 1],
      [-1, 1],
    ]);
    const n = nearest(track, [1, 0.01]);
    expect(n.offset).toBeGreaterThan(0);
  });

  it('covers a spot fully over the tape and not at all far from it', () => {
    expect(tapeCoverage(0, 0.019, 0.004)).toBe(1);
    expect(tapeCoverage(0.02, 0.019, 0.004)).toBe(0);
  });

  it('finds the line to the right when the right sensors see black', () => {
    expect(linePosition([0, 0, 0.2, 1, 0.6])).toBeGreaterThan(10);
    expect(linePosition([0, 0, 0, 0, 0])).toBeNull();
  });

  it('starts on the line', () => {
    const st = startState();
    expect(Math.abs(nearest(PISTA, [st.x, st.y]).offset)).toBeLessThan(0.001);
  });
});

describe('26.6: tuning the line follower', { timeout: 60_000 }, () => {
  const lap = (r: ReturnType<typeof run>) => r.laps[0] ?? Infinity;

  it('leaves the track at the S with Kp 0,5', () => {
    const r = run({ kp: 0.5, kd: 0, ki: 0, base: 40 }, 30);
    expect(r.off).toBe(true);
    expect(r.t).toBeGreaterThan(8);
  });

  it('completes a lap of about 20 s with Kp 2, zigzagging about 20 mm', () => {
    const r = run({ kp: 2, kd: 0, ki: 0, base: 40 }, 30);
    expect(r.off).toBe(false);
    expect(lap(r)).toBeCloseTo(20, -0.5);
    expect(r.wobble).toBeGreaterThan(15);
  });

  it('cuts the zigzag to about a third with Kd 0,1', () => {
    const p = run({ kp: 2, kd: 0, ki: 0, base: 40 }, 30);
    const pd = run({ kp: 2, kd: 0.1, ki: 0, base: 40 }, 30);
    expect(pd.wobble).toBeLessThan(p.wobble / 2.5);
    expect(lap(pd)).toBeLessThan(lap(p));
  });

  it('at 70 % only zigzags with Kp 2 alone and laps in about 12 s with Kp 3 and Kd 0,2', () => {
    const p = run({ kp: 2, kd: 0, ki: 0, base: 70 }, 30);
    expect(p.laps.length).toBe(0);
    expect(p.wobble).toBeGreaterThan(30);
    const pd = run({ kp: 3, kd: 0.2, ki: 0, base: 70 }, 30);
    expect(pd.off).toBe(false);
    expect(lap(pd)).toBeCloseTo(12, -0.5);
  });

  it('can lap under 10,5 s at full speed with Kp 5 and Kd 0,3', () => {
    const r = run({ kp: 5, kd: 0.3, ki: 0, base: 100 }, 25);
    expect(r.off).toBe(false);
    expect(Math.min(...r.laps)).toBeLessThan(10.5);
  });

  it('the controller advances and restarts', () => {
    const ctl = new FollowerController({ kp: 2 });
    ctl.advance(1);
    expect(ctl.getSnapshot().robot.t).toBeCloseTo(1, 2);
    expect(ctl.getSnapshot().trail.length).toBeGreaterThan(40);
    ctl.restart();
    expect(ctl.getSnapshot().robot.t).toBe(0);
  });
});

describe('26.4: the window and the threshold', () => {
  it('near a window black tape reads about 1 V and a 0,5 V threshold (trimpot at 90 %) sees it', () => {
    const sim = new Simulator(sensor);
    sim.setParam('S1', 'reflectance', 0.05);
    sim.setParam('S1', 'ambient', 0.0003);
    sim.refresh();
    expect(Number(sim.frame().readouts['S1.vce'])).toBeCloseTo(1, 0);
    expect(Number(sim.frame().readouts['L1.brightness'])).toBeLessThan(0.05);
    sim.setParam('P1', 'position', 0.9);
    sim.refresh();
    expect(Number(sim.frame().readouts['L1.brightness'])).toBeGreaterThan(0.3);
  });
});
