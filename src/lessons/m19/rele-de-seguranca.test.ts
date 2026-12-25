import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import doc from './rele-de-seguranca.circuit';

/** The behaviour and numbers the text of lesson 19.7 promises. */
describe('19.7 safety relay', () => {
  const bench = () => {
    const sim = new Simulator(doc);
    sim.refresh();
    const run = (seconds: number) => {
      for (let i = 0; i < Math.round(seconds / sim.dt); i++) sim.step();
      return sim.frame({ samples: false }).readouts;
    };
    const set = (id: string, param: string, value: string | boolean, seconds = 0.2) => {
      sim.setParam(id, param, value);
      return run(seconds);
    };
    const reset = () => {
      set('SR', 'pressed', true);
      return set('SR', 'pressed', false);
    };
    return { run, set, reset };
  };
  const running = (r: Record<string, unknown>) =>
    r['KS.armed'] === true && r['K1.closed'] === true && (r['M1.brightness'] as number) > 0.5;

  it('only starts after a reset, on the release of the button', () => {
    const { run, set, reset } = bench();
    expect(running(run(0.5))).toBe(false);
    expect(set('SR', 'pressed', true, 1)['KS.armed']).toBe(false);
    expect(running(set('SR', 'pressed', false))).toBe(true);
    expect(reset()['KS.armed']).toBe(true);
  });

  it('stops on the emergency stop and does not restart by itself', () => {
    const { run, set, reset } = bench();
    run(0.2);
    reset();
    expect(running(set('S0', 'pressed', true))).toBe(false);
    const released = set('S0', 'pressed', false);
    expect(released['KS.armed']).toBe(false);
    expect(released['KS.fault']).toBe(false);
    expect(running(reset())).toBe(true);
  });

  it('latches a fault when a contact is welded: it stops and refuses to restart', () => {
    const { run, set, reset } = bench();
    run(0.2);
    reset();
    set('S0', 'defect', 'colado');
    let r = set('S0', 'pressed', true, 0.3);
    expect(r['KS.armed']).toBe(false);
    expect(r['M1.brightness'] as number).toBeLessThan(0.05);
    // The fault appears only after the 0,5 s the channels may disagree.
    expect(r['KS.fault']).toBe(false);
    r = run(0.3);
    expect(r['KS.fault']).toBe(true);
    set('S0', 'pressed', false);
    expect(running(reset())).toBe(false);
    // Repaired: press and release the stop (both channels open), then reset.
    set('S0', 'defect', 'nenhum');
    set('S0', 'pressed', true);
    set('S0', 'pressed', false);
    expect(running(reset())).toBe(true);
  });

  it('after the repair needs both channels to open before a reset', () => {
    const { run, set, reset } = bench();
    run(0.2);
    reset();
    let r = set('S0', 'defect', 'partido', 0.8);
    expect(r['KS.armed']).toBe(false);
    expect(r['KS.fault']).toBe(true);
    set('S0', 'defect', 'nenhum');
    r = reset();
    expect(r['KS.armed']).toBe(false);
    set('S0', 'pressed', true);
    set('S0', 'pressed', false);
    expect(running(reset())).toBe(true);
  });
});
