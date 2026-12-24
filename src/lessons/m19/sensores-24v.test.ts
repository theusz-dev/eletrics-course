import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import doc from './sensores-24v.circuit';

/** The behaviour and numbers the text of lesson 19.6 promises. */
describe('19.6 sensors at 24 V', () => {
  const bench = () => {
    const sim = new Simulator(doc);
    sim.refresh();
    const set = (values: Record<string, string | boolean>) => {
      for (const [key, value] of Object.entries(values)) {
        const [id, param] = key.split('.') as [string, string];
        sim.setParam(id, param, value);
      }
      for (let i = 0; i < 50; i++) sim.step();
      return sim.frame({ samples: false }).readouts;
    };
    return set;
  };
  const solved = { 'XT.i0': '1', 'XT.i1': '3', 'XT.i2': '4', 'XT.i3': '5' };

  it('reads each sensor on its input with the common at 0 V', () => {
    const set = bench();
    const idle = set(solved);
    for (const n of [0, 1, 2, 3]) expect(idle[`I${n}.on`]).toBe(false);
    const r = set({
      'S1.target': 'metal',
      'S3.target': 'papelao',
      'S4.target': 'agua',
      'B1.raised': true,
    });
    for (const n of [0, 1, 2, 3]) expect(r[`I${n}.on`]).toBe(true);
    // 24 V over a 4,7 kΩ input: about 5 mA.
    expect(r['I0.current'] as number).toBeCloseTo(0.0051, 4);
    expect(r['S1.current'] as number).toBeCloseTo(0.0051, 4);
  });

  it('gives each sensing principle its own objects', () => {
    const set = bench();
    const sees = (id: string, target: string) =>
      set({ [`${id}.target`]: target })[`${id}.detecting`];
    expect(sees('S1', 'papelao')).toBe(false);
    expect(sees('S1', 'agua')).toBe(false);
    expect(sees('S3', 'papelao')).toBe(true);
    expect(sees('S3', 'agua')).toBe(false);
    for (const target of ['metal', 'papelao', 'agua']) expect(sees('S4', target)).toBe(true);
  });

  it('needs the common at +24 V for the NPN sensor, which then loses the PNP ones', () => {
    const set = bench();
    const metal = { 'S1.target': 'metal', 'S2.target': 'metal' };
    let r = set({ ...metal, 'XT.i0': '2', 'XT.i1': '1' });
    expect(r['S2.detecting']).toBe(true);
    expect(r['I0.on']).toBe(false);
    expect(r['I1.on']).toBe(true);
    r = set({ 'SC.actuated': true });
    expect(r['I0.on']).toBe(true);
    expect(r['I1.on']).toBe(false);
  });
});
