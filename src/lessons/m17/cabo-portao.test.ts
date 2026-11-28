import { describe, expect, it } from 'vitest';
import { CONDUCTORS, gate } from './cabo-portao';

const cci = CONDUCTORS[0]!.section;

describe('gate cable', () => {
  it('matches the simulation of lesson 17.4', () => {
    expect(gate({ metres: 30, section: 1.5, pairs: 1 }).current).toBeCloseTo(0.97, 2);
    const long = gate({ metres: 40, section: cci, pairs: 1 });
    expect(long.current).toBeGreaterThan(0.53);
    expect(long.current).toBeLessThan(0.58);
    expect(long.opens).toBe(false);
    expect(gate({ metres: 40, section: cci, pairs: 2 }).opens).toBe(true);
  });

  it('gives the longest run that still opens', () => {
    const r = gate({ metres: 10, section: cci, pairs: 1 });
    expect(r.maxMetres).toBeGreaterThan(30);
    expect(r.maxMetres).toBeLessThan(35);
    expect(gate({ metres: r.maxMetres, section: cci, pairs: 1 }).current).toBeCloseTo(0.6, 6);
    expect(gate({ metres: 10, section: cci, pairs: 2 }).maxMetres).toBeCloseTo(2 * r.maxMetres, 6);
  });
});
