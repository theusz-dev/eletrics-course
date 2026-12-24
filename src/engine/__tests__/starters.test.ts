import { describe, expect, it } from 'vitest';
import type { CircuitDoc, SimFrame } from '../contract';
import { Simulator } from '../analysis/simulator';
import { netlist, type NetPart } from './utils';

/** The devices of the star-delta starter: timer relay and six-terminal motor. */
const qs: CircuitDoc['analysis'] = { kind: 'quasi-static', frequency: 60, dtMech: 0.01 };

const ac = (id: string, node: string, volts: number, phase = 0): NetPart => ({
  id,
  type: 'ac-voltage',
  nodes: [node, '0'],
  params: { amplitude: volts * Math.SQRT2, frequency: 60, phase },
});

function bench(parts: NetPart[]) {
  const sim = new Simulator(netlist('starters', parts, qs));
  sim.refresh();
  const run = (seconds: number): SimFrame => {
    for (let i = 0; i < Math.round(seconds / sim.dt); i++) sim.step();
    return sim.frame({ samples: false });
  };
  return { sim, run };
}

describe('timer-relay', () => {
  const build = () =>
    bench([
      ac('V1', 'L', 127),
      { id: 'S1', type: 'switch', nodes: ['L', 'c'], params: { closed: true } },
      { id: 'KT', type: 'timer-relay', nodes: ['c', '0'], params: { coilVoltage: 127, delay: 2 } },
      { id: 'NA', type: 'linked-contact', nodes: ['L', 'a'], params: { of: 'KT' } },
      {
        id: 'NF',
        type: 'linked-contact',
        nodes: ['L', 'b'],
        params: { of: 'KT', normallyClosed: true },
      },
      { id: 'RA', type: 'resistor', nodes: ['a', '0'] },
      { id: 'RB', type: 'resistor', nodes: ['b', '0'] },
    ]);

  it('moves its contacts only after the delay, and releases at once', () => {
    const { sim, run } = build();
    let f = run(1.9);
    expect(f.readouts['KT.energized']).toBe(true);
    expect(f.readouts['NA.closed']).toBe(false);
    expect(f.readouts['NF.closed']).toBe(true);
    f = run(0.2);
    expect(f.readouts['KT.done']).toBe(true);
    expect(f.readouts['NA.closed']).toBe(true);
    expect(f.readouts['NF.closed']).toBe(false);
    sim.setParam('S1', 'closed', false);
    f = run(0.05);
    expect(f.readouts['NA.closed']).toBe(false);
    expect(f.readouts['KT.elapsed']).toBe(0);
  });
});

describe('ac-motor-3ph-6t', () => {
  /** 127/220 V network; `link` joins the winding ends in star or delta. */
  const build = (link: 'estrela' | 'triangulo') => {
    const ends = link === 'estrela' ? { w2: 's', u2: 's', v2: 's' } : { u2: 'b', v2: 'c', w2: 'a' };
    return bench([
      ac('V1', 'a', 127),
      ac('V2', 'b', 127, -120),
      ac('V3', 'c', 127, 120),
      // A tiny series resistor to read the line current.
      { id: 'RL', type: 'resistor', nodes: ['a', 'a1'], params: { resistance: 0.001 } },
      {
        id: 'M1',
        type: 'ac-motor-3ph-6t',
        nodes: { u1: 'a1', v1: 'b', w1: 'c', ...ends, ...(link === 'triangulo' && { w2: 'a1' }) },
      },
    ]);
  };

  it('draws a third of the current in star, and turns forward both ways', () => {
    const star = build('estrela').run(0.01);
    const delta = build('triangulo').run(0.01);
    const iY = star.readouts['RL.current'] as number;
    const iD = delta.readouts['RL.current'] as number;
    expect(iD / iY).toBeCloseTo(3, 1);
    expect(star.readouts['M1.windingVoltage'] as number).toBeCloseTo(127, 0);
    expect(delta.readouts['M1.windingVoltage'] as number).toBeCloseTo(220, 0);
    for (const link of ['estrela', 'triangulo'] as const)
      expect(build(link).run(3).readouts['M1.direction']).toBe(1);
  });
});
