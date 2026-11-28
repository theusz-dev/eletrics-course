import { describe, expect, it } from 'vitest';
import { plan } from './backup';

describe('home backup plan (17.6)', () => {
  it('modem, lights and cameras for 4 h', () => {
    const p = plan(['modem', 'luzes', 'cameras'], 4);
    expect(p.running).toBe(83);
    expect(p.energy).toBe(332);
    expect(p.inverter).toBe(300);
    expect(p.batteries).toBe(1);
    expect(p.needsSine).toBe(false);
  });

  it('the fridge is sized by its start, not by its average', () => {
    const p = plan(['modem', 'luzes', 'geladeira'], 8);
    expect(p.running).toBe(198);
    expect(p.surge).toBe(948);
    expect(p.average).toBeCloseTo(108, 6);
    expect(p.inverter).toBe(600);
    expect(p.needsSine).toBe(true);
    expect(p.batteries).toBe(2);
  });

  it('the pump needs a 1.000 W inverter', () => {
    expect(plan(['bomba'], 1).inverter).toBe(1000);
  });

  it('nothing picked needs nothing', () => {
    const p = plan([], 4);
    expect(p.batteries).toBe(0);
    expect(p.energy).toBe(0);
  });
});
