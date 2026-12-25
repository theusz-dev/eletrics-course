import { describe, expect, it } from 'vitest';
import type { CircuitDoc, ParamValue } from '../contract';
import { Simulator } from '../analysis/simulator';
import { BAND, rfWave } from '../devices/rf-source';

/** The antenna source across a resistor equal to its own resistance. */
function bench(params: Record<string, ParamValue>, kind: 'transient' | 'sweep'): CircuitDoc {
  return {
    id: 'test/rf-source',
    title: 'Sinal de rádio',
    description: 'Teste do sinal de rádio.',
    analysis:
      kind === 'transient'
        ? { kind: 'transient', dt: 2e-8 }
        : { kind: 'ac-sweep', source: 'ANT', fStart: 1e5, fStop: 1e7, points: 5 },
    elements: [
      { id: 'ANT', type: 'rf-source', a: [0, 0], b: [0, 10], params },
      { id: 'R1', type: 'resistor', a: [0, 0], b: [10, 0], params: { resistance: 1000 } },
      { id: 'R2', type: 'resistor', a: [10, 0], b: [10, 10], params: { resistance: 1 } },
      {
        id: 'W1',
        type: 'wire',
        points: [
          [10, 10],
          [0, 10],
        ],
      },
      { id: 'G', type: 'ground', at: [0, 10] },
    ],
    probes: [{ id: 'V', kind: 'voltage', plus: 'R1.a', minus: 'GND' }],
  };
}

describe('rf-source', () => {
  it('makes AM with the envelope 1 + m·sin', () => {
    const p = { signal: 'am', amplitude: 2, frequency: 1e6, tone: 1000, depth: 0.5 };
    // A quarter of the tone and a quarter of the carrier: envelope peak, carrier peak.
    expect(rfWave(p, 0.25e-3 + 0.25e-6)).toBeCloseTo(2 * 1.5, 2);
    expect(rfWave(p, 0.75e-3 + 0.25e-6)).toBeCloseTo(2 * 0.5, 2);
  });

  it('keeps FM at constant amplitude', () => {
    const p = { signal: 'fm', amplitude: 1, frequency: 1e6, tone: 1000, deviation: 75e3 };
    let max = 0;
    for (let k = 0; k < 20000; k++) max = Math.max(max, Math.abs(rfWave(p, k * 1.3e-8)));
    expect(max).toBeLessThanOrEqual(1 + 1e-9);
    expect(max).toBeGreaterThan(0.999);
  });

  it('puts three stations in the medium-wave band', () => {
    expect(BAND.map((s) => s.frequency)).toEqual([640e3, 1000e3, 1400e3]);
    for (const s of BAND) expect(s.frequency).toBeGreaterThan(530e3);
  });

  it('drives a load through its resistance in the transient analysis', () => {
    const sim = new Simulator(
      bench({ signal: 'portadora', amplitude: 1, frequency: 1e6, rout: 1000 }, 'transient'),
    );
    sim.refresh();
    let max = 0;
    for (let k = 0; k < 200; k++) {
      sim.step();
      max = Math.max(max, Math.abs(Number(sim.frame().readouts.V)));
    }
    expect(max).toBeCloseTo(0.5, 2);
  });

  it('carries the test signal of a sweep behind its resistance', () => {
    const sim = new Simulator(bench({ rout: 1000 }, 'sweep'));
    sim.refresh();
    const frame = sim.frame();
    for (const g of frame.sweep!.magnitude.V!) expect(g).toBeCloseTo(0.5, 3);
  });
});
