import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import doc from './partida-direta.circuit';

/** The numbers and behaviour the text of lesson 19.2 promises. */
describe('19.2 direct start', () => {
  const bench = () => {
    const sim = new Simulator(doc);
    sim.refresh();
    const run = (seconds: number) => {
      let frame = sim.frame({ samples: false });
      for (let i = 0; i < Math.round(seconds / sim.dt); i++) {
        sim.step();
        frame = sim.frame({ samples: false });
      }
      return frame.readouts;
    };
    const press = (id: string, param = 'pressed') => {
      sim.setParam(id, param, true);
      const during = run(0.2);
      sim.setParam(id, param, false);
      return during;
    };
    return { sim, run, press };
  };

  it('seals itself in and drops out with B0', () => {
    const { run, press } = bench();
    expect(run(0.5)['K1.closed']).toBe(false);
    const starting = press('B1');
    expect(starting['M1.current'] as number).toBeGreaterThan(15);
    const running = run(5);
    expect(running['K1.closed']).toBe(true);
    expect(running['H1.brightness'] as number).toBeGreaterThan(0.5);
    expect(running['M1.rpm'] as number).toBeCloseTo(1746, -1);
    expect(running['M1.current'] as number).toBeCloseTo(2.3, 1);
    press('B0');
    expect(run(3)['K1.closed']).toBe(false);
  });

  it('trips the overload relay on overload and restarts only after reset and B1', () => {
    const { sim, run, press } = bench();
    press('B1');
    run(5);
    sim.setParam('M1', 'load', 8);
    expect(run(5)['M1.current'] as number).toBeCloseTo(5, 0);
    const tripped = run(10);
    expect(tripped['FT1.tripped']).toBe(true);
    expect(tripped['K1.closed']).toBe(false);
    expect(tripped['H2.brightness'] as number).toBeGreaterThan(0.5);
    sim.setParam('M1', 'load', 3);
    run(30);
    press('FT1', 'reset');
    const reset = run(1);
    expect(reset['FT1.tripped']).toBe(false);
    expect(reset['K1.closed']).toBe(false);
    press('B1');
    expect(run(1)['K1.closed']).toBe(true);
  });

  it('trips when a phase is missing', () => {
    const { sim, run, press } = bench();
    press('B1');
    run(5);
    sim.setParam('S3', 'closed', false);
    expect(run(20)['FT1.tripped']).toBe(true);
  });
});
