import { describe, expect, it } from 'vitest';
import { run } from '../m12/__tests__/sim';
import doc from './modulo-de-rele.circuit';

describe('24.1 relay module circuit', () => {
  it('switches the relay with the numbers the lesson quotes', () => {
    const x = run(doc).to(0.1);
    expect(x.readouts()['K1.closed']).toBe(false);
    x.set('S1.closed', true).to(0.3);
    const r = x.readouts();
    expect(r['K1.closed']).toBe(true);
    expect(Number(r['IB'])).toBeCloseTo(0.0025, 4);
    expect(Number(r['IK'])).toBeCloseTo(0.072, 2);
    expect(Number(r['IL'])).toBeCloseTo(0.44, 2);
    expect(r['Q1.region']).toBe('saturação');
  });

  it('does not pull the relay with a 100 kΩ base resistor', () => {
    const x = run(doc).to(0.05);
    x.set('R1.resistance', 100_000).set('S1.closed', true).to(0.3);
    const r = x.readouts();
    expect(Number(r['IB'])).toBeCloseTo(0.000026, 5);
    expect(Number(r['IK'])).toBeLessThan(0.01);
    expect(r['K1.closed']).toBe(false);
  });
});
