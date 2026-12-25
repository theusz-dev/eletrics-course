import { describe, expect, it } from 'vitest';
import type { CircuitDoc } from '../../engine';
import { Simulator } from '../../engine/analysis/simulator';
import { netlist, type NetPart } from '../../engine/__tests__/utils';
import * as m from './vf-motor';

/** The numbers of lesson 19.5, and the widget model against the engine. */
function engine(hz: number, load: number) {
  const source = (id: string, node: string, phase: number): NetPart => ({
    id,
    type: 'ac-voltage',
    nodes: [node, '0'],
    params: { amplitude: (m.vfVolts(hz) / Math.sqrt(3)) * Math.SQRT2, frequency: hz, phase },
  });
  const analysis: CircuitDoc['analysis'] = { kind: 'quasi-static', frequency: hz, dtMech: 0.01 };
  const parts: NetPart[] = [
    source('V1', 'a', 0),
    source('V2', 'b', -120),
    source('V3', 'c', 120),
    {
      id: 'M1',
      type: 'ac-motor-3ph',
      nodes: { u: 'a', v: 'b', w: 'c' },
      params: { inertia: m.INERTIA, load },
    },
  ];
  const sim = new Simulator(netlist('vf', parts, analysis));
  sim.refresh();
  for (let i = 0; i < 800; i++) sim.step();
  return sim.frame({ samples: false }).readouts;
}

describe('19.5 V/f model', () => {
  it('runs where the engine motor runs, at 30 and 60 Hz', () => {
    for (const hz of [30, 60]) {
      const r = engine(hz, 2);
      const p = m.runningPoint(hz, 2)!;
      expect(p.rpm).toBeCloseTo(r['M1.rpm'] as number, 0);
      expect(p.current).toBeCloseTo(r['M1.current'] as number, 1);
    }
  });

  it('has the voltages, speeds and torques of the text', () => {
    expect(m.vfVolts(30)).toBeCloseTo(110);
    expect(m.vfVolts(90)).toBe(220);
    expect(m.runningPoint(30, 2)!.rpm).toBeCloseTo(863, -1);
    expect(m.runningPoint(5, 2, 0)).toBeNull();
    expect(m.runningPoint(5, 2, 0.05)!.rpm).toBeCloseTo(130, -1);
    expect(m.runningPoint(90, 2)!.rpm).toBeGreaterThan(2600);
    expect(m.breakdown(60, 220).torque).toBeCloseTo(15.6, 1);
    expect(m.breakdown(90, 220).torque).toBeCloseTo(8.1, 1);
    expect(m.runningPoint(90, 9)).toBeNull();
  });

  it('gives the soft-starter enough torque at 50 % and not at 40 %', () => {
    const needed = m.LOAD + 0.06;
    expect(m.motorAt(0, 60, 110).torque).toBeGreaterThan(needed);
    expect(m.motorAt(0, 60, 88).torque).toBeLessThan(needed);
    expect(m.motorAt(0, 60, 220).torque).toBeCloseTo(11.9, 1);
  });

  it('compares the three starts', () => {
    const peak = (k: m.StartKind) => Math.max(...m.simulateStart(k).map((s) => s.current));
    expect(peak('direct')).toBeCloseTo(19.2, 0);
    expect(peak('soft')).toBeCloseTo(10.8, 0);
    expect(peak('inverter')).toBeLessThan(3);
    for (const k of ['direct', 'soft', 'inverter'] as const)
      expect(m.simulateStart(k).at(-1)!.rpm).toBeCloseTo(1764, -1);
  });

  it('checks the stopping example', () => {
    expect(m.kineticEnergy(1764)).toBeCloseTo(682, 0);
    expect(m.coastTime(1764)).toBeCloseTo(3.5, 1);
    expect(m.brakingTorque(1764, 1)).toBeCloseTo(5.3, 1);
  });
});
