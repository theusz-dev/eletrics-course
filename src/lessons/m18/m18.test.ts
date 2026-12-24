import { describe, expect, it } from 'vitest';
import type { CircuitDoc, ParamValue, SimFrame } from '../../engine/contract';
import { checkGoal } from '../../engine/analysis/goals';
import { Simulator } from '../../engine/analysis/simulator';
import { validateCircuit } from '../../engine/format/validate';
import ferro from './ferro.circuit';
import { speedKey } from '../../scenes/ventilador-mesa/speed-key';
import ventilador from './ventilador-de-mesa.circuit';

/**
 * The quasi-static circuits of module 18 (the generic lesson test only runs
 * DC and transient goals): their goals are the numbers the lessons quote.
 */
function run(doc: CircuitDoc, settings: Record<string, ParamValue>, seconds: number): SimFrame {
  const sim = new Simulator(doc);
  for (const [key, value] of Object.entries(settings)) {
    const dot = key.indexOf('.');
    sim.setParam(key.slice(0, dot), key.slice(dot + 1), value);
  }
  sim.refresh();
  while (sim.t < seconds) sim.step();
  return sim.frame({ samples: false });
}

for (const doc of [ferro, ventilador] as CircuitDoc[]) {
  describe(doc.id, () => {
    it('is valid', () => expect(validateCircuit(doc).errors).toEqual([]));
    for (const goal of doc.goals ?? []) {
      it(`meets goal "${goal.id}"`, () => {
        const frame = run(doc, goal.solution ?? {}, goal.at ?? 1);
        expect(
          checkGoal(goal, frame),
          `${goal.check.readout} = ${String(frame.readouts[goal.check.readout])}`,
        ).toBe(true);
      });
    }
  });
}

/** The page ticks a goal the first time it holds, even in passing. */
it.each([
  [ferro as CircuitDoc, 120, ['corrente', 'algodao']],
  [ventilador as CircuitDoc, 20, ['velocidade-3']],
])('does not tick a challenge the student has not done: $id', (doc, seconds, expected) => {
  const sim = new Simulator(doc);
  sim.refresh();
  const met = new Set<string>();
  while (sim.t < seconds) {
    sim.step();
    const frame = sim.frame({ samples: false });
    for (const goal of doc.goals ?? []) if (checkGoal(goal, frame)) met.add(goal.id);
  }
  expect([...met]).toEqual(expected);
});

describe('iron (18.2)', () => {
  it.each([
    [200, 183, 202],
    [120, 103, 122],
  ])('swings around the %i °C setting', (setpoint, min, max) => {
    for (const t of [300, 330, 360]) {
      const r = run(ferro, { 'TE.setpoint': setpoint }, t).readouts;
      expect(r['R1.temperature']).toBeGreaterThan(min);
      expect(r['R1.temperature']).toBeLessThan(max);
    }
  });

  it('reaches the cotton setting in about 80 s and the pilot lamp goes out', () => {
    const heating = run(ferro, {}, 75).readouts;
    expect(heating['TE.closed']).toBe(true);
    expect(heating['LP.brightness']).toBeGreaterThan(0.8);
    const off = run(ferro, {}, 84).readouts;
    expect(off['TE.closed']).toBe(false);
    expect(off['LP.brightness']).toBeLessThan(0.05);
  });

  it('lights the pilot but stays cold with a broken element', () => {
    const r = run(ferro, { 'R1.fault': 'open' }, 60).readouts;
    expect(r['LP.brightness']).toBeGreaterThan(0.8);
    expect(r['R1.temperature']).toBeLessThan(26);
  });
});

describe('table fan (18.3)', () => {
  it('turns at about 790 rpm at speed 1', () => {
    const r = run(ventilador, { 'L1.inductance': 0.5 }, 30).readouts;
    expect(r['M1.rpm']).toBeGreaterThan(770);
    expect(r['M1.rpm']).toBeLessThan(810);
  });

  it('turns at about 1.100 rpm at speed 2 and does not blow the thermal fuse', () => {
    const r = run(ventilador, { 'L1.inductance': 0.4 }, 600).readouts;
    expect(r['M1.rpm']).toBeGreaterThan(1080);
    expect(r['M1.rpm']).toBeLessThan(1120);
    expect(r['FT.blown']).toBe(false);
  });

  it.each([
    [1e-6, 3],
    [0.4, 2],
    [0.5, 1],
  ])('shows the pressed key in the 3D scene (coil of %f H)', (inductance, key) => {
    const r = run(ventilador, { 'L1.inductance': inductance }, 3).readouts;
    expect(speedKey(Number(r['L1.voltage']), Number(r['IM']))).toBe(key);
  });

  it('hides a weak capacitor at speed 3 and shows it at speed 1', () => {
    const fast = run(ventilador, { 'C1.fault': 'weak' }, 20).readouts;
    expect(fast['M1.rpm']).toBeGreaterThan(1550);
    const slow = run(ventilador, { 'C1.fault': 'weak', 'L1.inductance': 0.5 }, 40).readouts;
    expect(slow['M1.rpm']).toBeLessThan(450);
  });

  it('does not start at speed 1 with a dry bushing', () => {
    const r = run(ventilador, { 'L1.inductance': 0.5, 'M1.load': 0.06 }, 10).readouts;
    expect(r['M1.humming']).toBe(true);
  });

  it('still starts at speed 3 with a dry bushing', () => {
    const r = run(ventilador, { 'M1.load': 0.06 }, 20).readouts;
    expect(r['M1.rpm']).toBeGreaterThan(1580);
  });

  it('blows the thermal fuse in less than a minute with the rotor locked', () => {
    const r = run(ventilador, { 'M1.load': 2 }, 45).readouts;
    expect(r['FT.blown']).toBe(true);
  });
});
