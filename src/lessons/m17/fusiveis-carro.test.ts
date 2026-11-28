import { describe, expect, it } from 'vitest';
import { CIRCUITS, judge, rightFuse } from './fusiveis-carro';

const byId = (id: string) => CIRCUITS.find((c) => c.id === id)!;

describe('car fuses', () => {
  it('picks the smallest standard fuse with 25 % margin', () => {
    expect(CIRCUITS.map(rightFuse)).toEqual([15, 5, 10, 20, 15]);
  });

  it('the right fuse never exceeds what the wire takes', () => {
    for (const c of CIRCUITS) expect(rightFuse(c)).toBeLessThanOrEqual(c.wireMax);
  });

  it('judges each choice', () => {
    const farol = byId('farol');
    expect(judge(farol, 10)).toBe('pequeno');
    expect(judge(farol, 15)).toBe('certo');
    expect(judge(farol, 20)).toBe('folgado');
    expect(judge(farol, 30)).toBe('perigoso');
    expect(judge(byId('lanternas'), 10)).toBe('perigoso');
  });
});
