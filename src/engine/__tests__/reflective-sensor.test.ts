import { describe, expect, it } from 'vitest';
import type { CircuitDoc, ParamValue } from '../contract';
import { Simulator } from '../analysis/simulator';
import { distanceFactor } from '../devices/reflective-sensor';

/** 5 V, 220 Ω into the infrared LED, 10 kΩ pull-up on the phototransistor. */
function bench(params: Record<string, ParamValue>, ledResistor = 220): CircuitDoc {
  return {
    id: 'test/reflective-sensor',
    title: 'Sensor refletivo',
    description: 'Teste do sensor refletivo.',
    analysis: { kind: 'dc' },
    elements: [
      { id: 'V1', type: 'dc-voltage', a: [0, 4], b: [0, 20], params: { voltage: 5 } },
      { id: 'G1', type: 'ground', at: [0, 20] },
      {
        id: 'W1',
        type: 'wire',
        points: [
          [0, 4],
          [0, 0],
          [6, 0],
          [16, 0],
        ],
      },
      { id: 'R1', type: 'resistor', a: [6, 0], b: [6, 11], params: { resistance: ledResistor } },
      {
        id: 'W2',
        type: 'wire',
        points: [
          [6, 11],
          [7, 11],
        ],
      },
      { id: 'S1', type: 'reflective-sensor', at: [10, 12], params },
      { id: 'G2', type: 'ground', at: [7, 13] },
      { id: 'R2', type: 'resistor', a: [16, 0], b: [16, 11], params: { resistance: 10000 } },
      {
        id: 'W3',
        type: 'wire',
        points: [
          [16, 11],
          [13, 11],
        ],
      },
      { id: 'G3', type: 'ground', at: [13, 13] },
    ],
  };
}

function read(params: Record<string, ParamValue>, ledResistor?: number) {
  const sim = new Simulator(bench(params, ledResistor));
  sim.refresh();
  return sim.frame().readouts;
}

describe('reflective-sensor', () => {
  it('pulls about 1 mA per 10 mA of LED over white paper at the best height', () => {
    // 5 V − 1,2 V over 380 Ω ≈ 10 mA; the 10 kΩ pull-up saturates with that.
    const r = read({ reflectance: 0.9, distance: 2.5 }, 380);
    expect(Number(r['S1.ledCurrent'])).toBeCloseTo(0.01, 2);
    expect(Number(r['S1.vce'])).toBeLessThan(0.2);
    const ratio = Number(r['S1.ic']) / Number(r['S1.ledCurrent']);
    expect(ratio).toBeLessThan(0.15);
  });

  it('reads high over black tape and low over white', () => {
    expect(Number(read({ reflectance: 0.05 })['S1.vce'])).toBeGreaterThan(3.5);
    expect(Number(read({ reflectance: 0.9 })['S1.vce'])).toBeLessThan(0.2);
  });

  it('adds ambient infrared to the collector current even with the LED dark', () => {
    const r = read({ reflectance: 0.05, ambient: 2e-4 }, 1e9);
    expect(Number(r['S1.ic'])).toBeCloseTo(2e-4, 5);
    expect(Number(r['S1.vce'])).toBeCloseTo(3, 1);
  });

  it('burns the LED without a resistor', () => {
    const sim = new Simulator({
      ...bench({}, 0.01),
      analysis: { kind: 'transient', dt: 1e-3 },
    });
    sim.refresh();
    while (sim.t < 1) sim.step();
    expect(sim.frame().readouts['S1.burned']).toBe(true);
  });

  it('peaks at 2,5 mm', () => {
    expect(distanceFactor(2.5)).toBe(1);
    expect(distanceFactor(5)).toBeLessThan(distanceFactor(2.5));
    expect(distanceFactor(0)).toBe(0);
  });
});
