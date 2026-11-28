import { describe, expect, it } from 'vitest';
import type { CircuitDoc, ParamValue, SimFrame } from '../../engine/contract';
import { checkGoal } from '../../engine/analysis/goals';
import { Simulator } from '../../engine/analysis/simulator';
import { validateCircuit } from '../../engine/format/validate';
import escadaSensor from './escada-sensor.circuit';
import porteiro from './porteiro.circuit';
import ventilador from './ventilador.circuit';

/**
 * The quasi-static circuits of module 17 (the generic lesson test only runs
 * DC and transient goals): their goals are the numbers the lessons quote.
 */
function settle(doc: CircuitDoc, settings: Record<string, ParamValue> = {}, seconds = 1): SimFrame {
  const sim = new Simulator(doc);
  for (const [key, value] of Object.entries(settings)) {
    const dot = key.indexOf('.');
    sim.setParam(key.slice(0, dot), key.slice(dot + 1), value);
  }
  sim.refresh();
  while (sim.t < seconds) sim.step();
  return sim.frame({ samples: false });
}

const quasiStatic: CircuitDoc[] = [ventilador, escadaSensor, porteiro];

for (const doc of quasiStatic) {
  describe(doc.id, () => {
    it('is valid', () => expect(validateCircuit(doc).errors).toEqual([]));
    for (const goal of doc.goals ?? []) {
      it(`meets goal "${goal.id}"`, () => {
        const frame = settle(doc, goal.solution ?? {}, goal.at ?? 1);
        expect(
          checkGoal(goal, frame),
          `${goal.check.readout} = ${String(frame.readouts[goal.check.readout])}`,
        ).toBe(true);
        expect(frame.events.filter((e) => e.kind === 'damaged')).toEqual([]);
      });
    }
  });
}

describe('ceiling fan (17.1)', () => {
  it('draws less power at lower speeds', () => {
    const p = (c: number) =>
      Number(settle(ventilador, { 'CV.capacitance': c }, 20).readouts['M1.power']);
    expect(p(1e-3)).toBeGreaterThan(p(18e-6));
    expect(p(18e-6)).toBeGreaterThan(p(15e-6));
  });
});
