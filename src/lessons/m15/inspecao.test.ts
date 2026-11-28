import { describe, expect, it } from 'vitest';
import { meta } from '../../three/parts/relay-timer-board';
import { DEFECTS, roundOrder } from './inspecao';

describe('board inspection (15.3)', () => {
  it('covers every single defect the 3D board can draw', () => {
    const drawable = [
      'capacitor-estufado',
      'resistor-queimado',
      'fusivel-queimado',
      'solda-fria',
      'trilha-rompida',
    ];
    expect(DEFECTS.map((d) => d.id).sort()).toEqual([...drawable].sort());
    expect(meta.defaults.defect).toBe('nenhum');
  });

  it('plays each defect once per round set, in an order that changes with the seed', () => {
    const orders = [1, 2, 3, 4].map(roundOrder);
    for (const o of orders) expect([...o].sort()).toEqual(DEFECTS.map((d) => d.id).sort());
    expect(new Set(orders.map((o) => o.join())).size).toBeGreaterThan(1);
  });

  it('gives every defect a sign, a check, a cause and a fix', () => {
    for (const d of DEFECTS) {
      for (const text of [d.where, d.sign, d.confirm, d.cause, d.fix])
        expect(text.length).toBeGreaterThan(20);
    }
  });
});
