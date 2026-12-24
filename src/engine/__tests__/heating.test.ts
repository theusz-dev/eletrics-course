import { describe, expect, it } from 'vitest';
import { Simulator } from '../analysis/simulator';
import type { CircuitDoc, ParamValue } from '../contract';
import { validateCircuit } from '../format/validate';

/** Mains, thermostat, thermal fuse and heating element in series. */
const heater = (
  volts: number,
  thermostat: Record<string, ParamValue> = {},
  element: Record<string, ParamValue> = {},
): CircuitDoc => ({
  id: 'teste/aquecedor',
  title: 'Aquecedor',
  description: 'Rede, termostato, fusível térmico e resistência em série.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.05 },
  elements: [
    { id: 'REDE', type: 'mains', at: [0, 10], params: { voltage: volts, impedance: 0.001 } },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [2, 8],
        [2, 0],
      ],
    },
    {
      id: 'TE',
      type: 'thermostat',
      a: [2, 0],
      b: [10, 0],
      params: { setpoint: 100, hysteresis: 10, heater: 'R1', ...thermostat },
    },
    {
      id: 'FT',
      type: 'thermal-fuse',
      a: [10, 0],
      b: [18, 0],
      params: { cutoff: 150, heater: 'R1' },
    },
    {
      id: 'R1',
      type: 'heating-element',
      a: [18, 0],
      b: [18, 10],
      params: { voltage: 127, power: 1000, heatCapacity: 200, loss: 2, ...element },
    },
    {
      id: 'WN',
      type: 'wire',
      points: [
        [18, 10],
        [2, 10],
      ],
    },
  ],
});

function run(doc: CircuitDoc, seconds: number) {
  const sim = new Simulator(doc);
  const messages: string[] = [];
  let min = Infinity;
  let max = -Infinity;
  while (sim.t < seconds) {
    sim.step();
    const frame = sim.frame({ samples: false });
    messages.push(...frame.events.filter((e) => e.kind === 'damaged').map((e) => e.message));
    if (sim.t > seconds / 2) {
      const t = Number(frame.readouts['R1.temperature']);
      min = Math.min(min, t);
      max = Math.max(max, t);
    }
  }
  return { r: sim.frame({ samples: false }).readouts, messages, min, max };
}

describe('heating element', () => {
  it('draws the rated power at the rated voltage', () => {
    const { r } = run(heater(127), 1);
    expect(r['R1.resistance']).toBeCloseTo(127 ** 2 / 1000, 3);
    expect(Number(r['R1.power'])).toBeGreaterThan(990);
    expect(Number(r['R1.current'])).toBeCloseTo(7.87, 1);
  });

  it('warms up as one thermal mass', () => {
    // ΔT = P/g·(1 − e^(−t·g/C)) = 500·(1 − e^(−0,1)) = 47,6 °C in 10 s.
    const { r } = run(heater(127), 10);
    expect(Number(r['R1.temperature'])).toBeGreaterThan(71);
    expect(Number(r['R1.temperature'])).toBeLessThan(74);
  });

  it('burns out on a mains voltage well above its own', () => {
    const { r, messages } = run(heater(220, { fault: 'welded' }, { heatCapacity: 2000 }), 40);
    expect(r['R1.burned']).toBe(true);
    expect(messages.join()).toContain('R1 queimou');
  });
});

describe('thermostat', () => {
  it('keeps the part between the opening and the closing temperature', () => {
    const { min, max } = run(heater(127), 200);
    expect(max).toBeGreaterThan(99);
    expect(max).toBeLessThan(102);
    expect(min).toBeGreaterThan(88);
    expect(min).toBeLessThan(91);
  });

  it('never heats when the contact is stuck open', () => {
    const { r } = run(heater(127, { fault: 'open' }), 20);
    expect(r['TE.closed']).toBe(false);
    expect(Number(r['R1.temperature'])).toBeCloseTo(25, 1);
  });

  it('follows its own temperature when it is not fixed to a part', () => {
    const doc = heater(127, { heater: '', temperature: 120 });
    expect(run(doc, 1).r['TE.closed']).toBe(false);
  });

  it('refuses a part that does not heat', () => {
    expect(validateCircuit(heater(127, { heater: 'REDE' })).errors).not.toEqual([]);
  });
});

describe('thermal fuse', () => {
  it('stays closed while the thermostat works', () => {
    expect(run(heater(127), 200).r['FT.blown']).toBe(false);
  });

  it('opens once, for good, when the thermostat welds', () => {
    const { r, messages } = run(heater(127, { fault: 'welded' }), 200);
    expect(r['FT.blown']).toBe(true);
    expect(Number(r['R1.temperature'])).toBeLessThan(100);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('O fusível térmico FT abriu a 150 °C');
  });
});
