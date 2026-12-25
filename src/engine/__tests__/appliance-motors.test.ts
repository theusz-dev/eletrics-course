import { describe, expect, it } from 'vitest';
import { Simulator } from '../analysis/simulator';
import type { CircuitDoc, ElementDoc, ParamValue } from '../contract';

/** One element across a 127 V, 60 Hz outlet. */
const onMains = (type: string, params: Record<string, ParamValue>): CircuitDoc => ({
  id: 'test/appliance',
  title: type,
  description: type,
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    { id: 'V', type: 'mains', at: [0, 8], params: { voltage: 127, impedance: 0.1 } } as ElementDoc,
    {
      id: 'W1',
      type: 'wire',
      points: [
        [2, 6],
        [2, 0],
        [6, 0],
      ],
    } as ElementDoc,
    { id: 'X', type, a: [6, 0], b: [14, 0], params } as ElementDoc,
    {
      id: 'R',
      type: 'resistor',
      a: [14, 0],
      b: [14, 8],
      params: { resistance: 0.1, watts: 1e6 },
    } as ElementDoc,
    {
      id: 'W2',
      type: 'wire',
      points: [
        [14, 8],
        [2, 8],
      ],
    } as ElementDoc,
  ],
  probes: [{ id: 'I', kind: 'current', element: 'X' }],
});

function after(sim: Simulator, seconds: number) {
  const end = sim.t + seconds;
  while (sim.t < end) sim.step();
  return sim.frame({ samples: false }).readouts;
}

describe('universal-motor', () => {
  it('draws more current and turns slower with load', () => {
    const free = after(new Simulator(onMains('universal-motor', { fanLoad: 0 })), 10);
    const loaded = after(new Simulator(onMains('universal-motor', { fanLoad: 1.5e-7 })), 10);
    expect(Number(free['X.rpm'])).toBeGreaterThan(20000);
    expect(Number(loaded['X.rpm'])).toBeLessThan(Number(free['X.rpm']) / 1.5);
    expect(Number(loaded['I'])).toBeGreaterThan(Number(free['I']));
  });

  it('is an open circuit without brushes', () => {
    const r = after(new Simulator(onMains('universal-motor', { brushes: 'gone' })), 2);
    expect(Number(r['I'])).toBeLessThan(0.01);
    expect(Number(r['X.rpm'])).toBeLessThan(1);
  });
});

describe('ptc-starter', () => {
  it('conducts cold and chokes its own current when hot', () => {
    const sim = new Simulator(onMains('ptc-starter', { resistance: 15 }));
    expect(Number(after(sim, 0.02)['I'])).toBeGreaterThan(4);
    expect(Number(after(sim, 10)['I'])).toBeLessThan(0.2);
  });

  it('never conducts when broken', () => {
    const r = after(new Simulator(onMains('ptc-starter', { resistance: 15, fault: 'open' })), 1);
    expect(Number(r['I'])).toBeLessThan(0.01);
  });
});

describe('overload-protector', () => {
  /** The same loop, with the resistor setting the current. */
  const loop = (ohms: number): CircuitDoc => {
    const doc = onMains('overload-protector', {});
    const load = doc.elements.find((e) => e.id === 'R') as unknown as {
      params: Record<string, ParamValue>;
    };
    load.params.resistance = ohms;
    return doc;
  };

  it('carries the running current for ever', () => {
    const r = after(new Simulator(loop(127 / 1.2)), 120);
    expect(r['X.trips']).toBe(0);
    expect(r['X.closed']).toBe(true);
  });

  it('opens on the stalled current and closes again by itself', () => {
    const sim = new Simulator(loop(127 / 4));
    expect(after(sim, 0.5)['X.closed']).toBe(true);
    const states = new Set<unknown>();
    let trips = 0;
    for (let i = 0; i < 120; i++) {
      const r = after(sim, 1);
      states.add(r['X.closed']);
      trips = Number(r['X.trips']);
    }
    expect(states).toEqual(new Set([true, false]));
    expect(trips).toBeGreaterThanOrEqual(2);
  });
});
