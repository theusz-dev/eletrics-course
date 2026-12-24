import { describe, expect, it } from 'vitest';
import { APPLIANCES, LEADS, measure, pickFault, reading, type ApplianceId } from './bancada';
import ferro from './ferro.circuit';

const read = (appliance: ApplianceId, fault: string, a: string, b: string) => {
  const it = APPLIANCES[appliance];
  return measure(
    it,
    it.faults.find((f) => f.id === fault)!,
    a,
    b,
  );
};

describe('iron on the bench', () => {
  it('uses the element of the simulated iron', () => {
    const element = ferro.elements.find((e) => e.id === 'R1')!;
    const { voltage, power } = (element as { params: { voltage: number; power: number } }).params;
    const part = APPLIANCES.ferro.parts.find((p) => p.id === 'resistencia')!;
    expect(part.ohms).toBeCloseTo(voltage ** 2 / power, 1);
  });

  it('reads the element through the plug when only the insulation failed', () => {
    expect(reading(read('ferro', 'fuga', 'P1', 'P2'))).toBe('13,9 Ω');
    expect(reading(read('ferro', 'fuga', 'P1', 'B'))).toBe('18,0 kΩ');
  });

  it('reads OL to the base when the insulation is good', () => {
    for (const f of ['cabo', 'termostato', 'fusivel', 'resistencia'])
      for (const p of ['P1', 'P2', 'R1', 'R2']) expect(read('ferro', f, p, 'B')).toBe(Infinity);
  });

  it.each([
    ['cabo', 'P1', 'T1'],
    ['termostato', 'T1', 'T2'],
    ['fusivel', 'T2', 'R1'],
    ['resistencia', 'R1', 'R2'],
  ])('shows OL only across the open part: %s', (fault, a, b) => {
    expect(read('ferro', fault, 'P1', 'P2')).toBe(Infinity);
    const pairs = [
      ['P1', 'T1'],
      ['T1', 'T2'],
      ['T2', 'R1'],
      ['R1', 'R2'],
      ['R2', 'P2'],
    ];
    for (const [x, y] of pairs)
      expect(Number.isFinite(read('ferro', fault, x!, y!))).toBe(!(x === a && y === b));
  });
});

describe('fan on the bench', () => {
  it('reads one winding from F or A to C, and both in series from F to A', () => {
    expect(reading(read('ventilador', 'bucha', 'F', 'C'))).toBe('35,2 Ω');
    expect(reading(read('ventilador', 'bucha', 'A', 'C'))).toBe('35,2 Ω');
    expect(reading(read('ventilador', 'bucha', 'F', 'A'))).toBe('70,2 Ω');
  });

  it('gives the same readings for the capacitor and the bushing: other tests tell them apart', () => {
    const points = APPLIANCES.ventilador.points.map((p) => p.id);
    for (const a of points)
      for (const b of points)
        expect(read('ventilador', 'capacitor', a, b)).toBe(read('ventilador', 'bucha', a, b));
  });

  it('hides the open auxiliary winding from the plug', () => {
    expect(reading(read('ventilador', 'auxiliar', 'P1', 'P2'))).toBe('35,6 Ω');
    expect(read('ventilador', 'auxiliar', 'A', 'C')).toBe(Infinity);
  });
});

describe('readings and faults', () => {
  it('shows the leads when the probes touch', () => {
    expect(read('ferro', 'cabo', 'P1', 'P1')).toBe(LEADS);
    expect(reading(Infinity)).toBe('OL');
  });

  it('never repeats the last fault and reaches every one', () => {
    for (const a of Object.values(APPLIANCES)) {
      const seen = new Set<string>();
      for (let turn = 0; turn < a.faults.length; turn++) {
        expect(pickFault(a, turn + 1).id).not.toBe(pickFault(a, turn).id);
        seen.add(pickFault(a, turn).id);
      }
      expect(seen.size).toBe(a.faults.length);
    }
  });
});
