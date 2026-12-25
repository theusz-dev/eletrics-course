import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import doc from './reversao.circuit';

/** The numbers and behaviour the text of lesson 19.3 promises. */
describe('19.3 reversing starter', () => {
  const bench = () => {
    const sim = new Simulator(doc);
    sim.refresh();
    let peak = 0;
    const events: string[] = [];
    const run = (seconds: number) => {
      let frame = sim.frame({ samples: false });
      for (let i = 0; i < Math.round(seconds / sim.dt); i++) {
        sim.step();
        frame = sim.frame({ samples: false });
        events.push(...frame.events.map((e) => e.message));
        peak = Math.max(peak, frame.readouts['F1.current'] as number);
      }
      return frame.readouts;
    };
    const press = (...ids: string[]) => {
      for (const id of ids) sim.setParam(id, 'pressed', true);
      run(0.2);
      for (const id of ids) sim.setParam(id, 'pressed', false);
    };
    return { sim, run, press, events, peak: () => peak, clear: () => (peak = 0) };
  };

  it('runs both ways, and the interlock ignores the other button', () => {
    const { run, press } = bench();
    press('B1');
    let r = run(5);
    expect(r['M1.rpm'] as number).toBeCloseTo(1746, -1);
    expect(r['M1.current'] as number).toBeCloseTo(2.3, 1);
    press('B2');
    r = run(1);
    expect(r['K1.closed']).toBe(true);
    expect(r['K2.closed']).toBe(false);
    press('B0');
    run(5);
    press('B2');
    r = run(5);
    expect(r['K2.closed']).toBe(true);
    expect(r['M1.rpm'] as number).toBeCloseTo(-1746, -1);
  });

  it('draws more current reversing on the run than starting from rest', () => {
    const { run, press, peak, clear } = bench();
    press('B1');
    run(5);
    expect(peak()).toBeCloseTo(19, 0);
    press('B0');
    clear();
    press('B2');
    run(1);
    expect(peak()).toBeGreaterThan(21);
  });

  it('shorts two phases without the interlock and blows F1 and F3', () => {
    const { sim, run, press, events, peak } = bench();
    sim.setParam('X21', 'closed', true);
    sim.setParam('X22', 'closed', true);
    press('B1');
    run(3);
    press('B2');
    const r = run(1);
    expect(r['F1.blown']).toBe(true);
    expect(r['F2.blown']).toBe(false);
    expect(r['F3.blown']).toBe(true);
    expect(peak()).toBeGreaterThan(1000);
    expect(events.join(' ')).toMatch(/fusível F1 rompeu/);
  });

  it('can still short if both buttons are pressed at the same instant', () => {
    const { run, press } = bench();
    press('B1', 'B2');
    expect(run(0.5)['F1.blown']).toBe(true);
  });
});
