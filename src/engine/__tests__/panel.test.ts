import { describe, expect, it } from 'vitest';
import type { CircuitDoc, SimEvent, SimFrame } from '../contract';
import { Simulator } from '../analysis/simulator';
import { netlist, type NetPart } from './utils';

const qs: CircuitDoc['analysis'] = { kind: 'quasi-static', frequency: 60, dtMech: 0.01 };
const r = (frame: SimFrame, key: string) => frame.readouts[key] as number;

class Bench {
  readonly sim: Simulator;
  readonly events: SimEvent[] = [];
  constructor(parts: NetPart[]) {
    this.sim = new Simulator(netlist('panel', parts, qs));
    this.sim.refresh();
  }
  run(seconds: number): SimFrame {
    let frame = this.sim.frame({ samples: false });
    for (let i = 0; i < Math.round(seconds / this.sim.dt); i++) {
      this.sim.step();
      frame = this.sim.frame({ samples: false });
      this.events.push(...frame.events);
    }
    return frame;
  }
}

const ac = (id: string, node: string, phase = 0): NetPart => ({
  id,
  type: 'ac-voltage',
  nodes: [node, '0'],
  params: { amplitude: 127 * Math.SQRT2, frequency: 60, phase },
});

describe('contactor-coil and linked-contact', () => {
  const build = (coilVoltage = 127) =>
    new Bench([
      ac('V1', 'L'),
      { id: 'S1', type: 'switch', nodes: ['L', 'c'], params: { closed: false } },
      { id: 'K1', type: 'contactor-coil', nodes: ['c', '0'], params: { coilVoltage } },
      { id: 'NA', type: 'linked-contact', nodes: ['L', 'a'], params: { of: 'K1' } },
      {
        id: 'NF',
        type: 'linked-contact',
        nodes: ['L', 'b'],
        params: { of: 'K1', normallyClosed: true },
      },
      { id: 'RA', type: 'resistor', nodes: ['a', '0'], params: { resistance: 1000 } },
      { id: 'RB', type: 'resistor', nodes: ['b', '0'], params: { resistance: 1000 } },
    ]);

  it('moves NA and NF contacts when the coil is fed and releases them after', () => {
    const b = build();
    let f = b.run(0.1);
    expect(f.readouts['NA.closed']).toBe(false);
    expect(f.readouts['NF.closed']).toBe(true);
    b.sim.setParam('S1', 'closed', true);
    f = b.run(0.1);
    expect(f.readouts['K1.closed']).toBe(true);
    expect(r(f, 'RA.current')).toBeCloseTo(0.127, 3);
    expect(r(f, 'RB.current')).toBeLessThan(1e-4);
    b.sim.setParam('S1', 'closed', false);
    expect(b.run(0.1).readouts['NA.closed']).toBe(false);
  });

  it('does not pull in on much less than its rated voltage', () => {
    const b = build(220);
    b.sim.setParam('S1', 'closed', true);
    expect(b.run(0.2).readouts['K1.closed']).toBe(false);
  });

  it('burns when fed far above its rated voltage', () => {
    const b = build(24);
    b.sim.setParam('S1', 'closed', true);
    expect(b.run(5).readouts['K1.burned']).toBe(true);
    expect(b.events.some((e) => e.kind === 'damaged')).toBe(true);
  });

  it('reports a link to something that has no contacts', () => {
    expect(
      () =>
        new Bench([
          ac('V1', 'L'),
          { id: 'R1', type: 'resistor', nodes: ['L', '0'] },
          { id: 'C1', type: 'linked-contact', nodes: ['L', '0'], params: { of: 'R1' } },
        ]),
    ).toThrow();
  });
});

describe('thermal-overload', () => {
  /**
   * Three resistive phases of `amps` through the relay set at 3 A, with its
   * thermal time run 10 times faster: divide the real times by 10.
   */
  const build = (amps: number, phases = 3) => {
    const parts: NetPart[] = [];
    const nodes: Record<string, string> = { l1: 'A', l2: 'B', l3: 'C', t1: 'a', t2: 'b', t3: 'c' };
    ['A', 'B', 'C'].forEach((n, k) => {
      parts.push(ac(`V${k}`, n, -120 * k));
      parts.push({
        id: `R${k}`,
        type: 'resistor',
        nodes: [n.toLowerCase(), '0'],
        params: { resistance: k < phases ? 127 / amps : 1e8, watts: 5000 },
      });
    });
    parts.push({
      id: 'FT1',
      type: 'thermal-overload',
      nodes,
      params: { setting: 3, timeScale: 10 },
    });
    parts.push({
      id: 'NF',
      type: 'linked-contact',
      nodes: ['A', 'x'],
      params: { of: 'FT1', normallyClosed: true },
    });
    parts.push({ id: 'RX', type: 'resistor', nodes: ['x', '0'], params: { resistance: 1e4 } });
    return new Bench(parts);
  };

  it('never trips at the set current', () => {
    const f = build(3).run(200);
    expect(f.readouts['FT1.tripped']).toBe(false);
  });

  it('trips a locked motor current in about 7 s (class 10) and 1,5 × in under 4 min', () => {
    const locked = build(21.6);
    expect(locked.run(0.5).readouts['FT1.tripped']).toBe(false);
    const f = locked.run(0.4);
    expect(f.readouts['FT1.tripped']).toBe(true);
    expect(f.readouts['NF.closed']).toBe(false);
    expect(build(4.5).run(24).readouts['FT1.tripped']).toBe(true);
  });

  it('trips sooner when a phase is missing', () => {
    const current = 3.2;
    expect(build(current).run(90).readouts['FT1.tripped']).toBe(false);
    const lost = build(current, 2);
    expect(lost.run(90).readouts['FT1.tripped']).toBe(true);
    expect(lost.events.at(-1)?.message).toMatch(/falta uma fase/);
  });

  it('only resets after cooling down', () => {
    const b = build(21.6);
    b.run(1);
    b.sim.setParam('FT1', 'reset', true);
    expect(b.run(0.1).readouts['FT1.tripped']).toBe(true);
    for (const k of [0, 1, 2]) b.sim.setParam(`R${k}`, 'resistance', 1e8);
    expect(b.run(30).readouts['FT1.tripped']).toBe(false);
  });
});
