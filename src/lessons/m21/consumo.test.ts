import { describe, expect, it } from 'vitest';
import { CIRCUITOS, correnteLida, kwhPorMes, picoNoResistor } from './consumo';

describe('energy metering (21.5)', () => {
  it('reads nothing with phase and neutral inside the same clamp', () => {
    expect(correnteLida(['chuveiro'], 'fase')).toBeCloseTo(25, 5);
    expect(correnteLida(['chuveiro'], 'fase-e-neutro')).toBe(0);
  });

  it('gives about 1.56 V peak for 100 A on 22 ohm, as the lesson says', () => {
    expect(picoNoResistor(100, 22)).toBeCloseTo(1.556, 3);
  });

  it('gives the monthly shower energy the lesson quotes', () => {
    expect(kwhPorMes(CIRCUITOS[0]!)).toBeCloseTo(115.5, 5);
  });
});
