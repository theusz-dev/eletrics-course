import { describe, expect, it } from 'vitest';
import { FAULT_IDS, reading, STEPS, type Step } from './energizacao';
import { score, SHEET } from './erros';
import { FOOTPRINTS, QUESTIONS } from './footprints';
import { curve, diagnose, type Profile } from './refluxo';

describe('schematic review (24.2)', () => {
  const wrong = SHEET.filter((p) => p.wrong).map((p) => p.ref);
  it('is solved only by marking exactly the four errors', () => {
    expect(wrong).toEqual(['C1', 'R1', 'Q1', 'D1']);
    expect(score(new Set(wrong)).solved).toBe(true);
    expect(score(new Set([...wrong, 'K1'])).solved).toBe(false);
  });
});

describe('footprints (24.3)', () => {
  it('asks about every drawing once', () => {
    expect(QUESTIONS.map((q) => q.id).sort()).toEqual(FOOTPRINTS.map((f) => f.id));
  });
});

describe('reflow profile (24.6)', () => {
  const good: Profile = { alloy: 'semChumbo', ramp: 1.5, soak: 90, peak: 245, above: 60 };
  it('accepts a typical lead-free profile', () => expect(diagnose(good)).toEqual([]));
  it('flags each limit', () => {
    expect(diagnose({ ...good, ramp: 5 })).toEqual(['rampa']);
    expect(diagnose({ ...good, soak: 30 })).toEqual(['patamar']);
    expect(diagnose({ ...good, peak: 225 })).toEqual(['frio']);
    expect(diagnose({ ...good, peak: 270 })).toEqual(['quente']);
    expect(diagnose({ ...good, above: 120 })).toEqual(['longo']);
  });
  it('draws time moving forward and reaches the peak', () => {
    for (const peak of [170, 245, 280]) {
      const c = curve({ ...good, peak });
      expect(c.every(([t], i) => i === 0 || t > c[i - 1]![0])).toBe(true);
      expect(Math.max(...c.map(([, v]) => v))).toBeGreaterThanOrEqual(Math.min(peak, 187));
    }
  });
});

describe('first power-up (24.7)', () => {
  it('gives every fault a distinct set of readings', () => {
    const seen = FAULT_IDS.map((f) =>
      (Object.keys(STEPS) as Step[]).map((s) => reading(f, s)).join('|'),
    );
    expect(new Set(seen).size).toBe(FAULT_IDS.length);
  });
});
