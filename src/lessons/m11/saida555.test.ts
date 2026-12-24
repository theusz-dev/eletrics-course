import { describe, expect, it } from 'vitest';
import { astable } from './calc555';
import { steadyLevel } from './saida555';

describe('LED of the 555 board (lesson 11.5)', () => {
  it('blinks at the real pace when the eye can follow', () => {
    // 10 kΩ, 68 kΩ and 10 µF: about 1 Hz.
    expect(steadyLevel(astable(10e3, 68e3, 10e-6), false)).toBeNull();
  });

  it('shows the average light when it is too fast', () => {
    const t = astable(10e3, 68e3, 100e-9);
    expect(steadyLevel(t, false)).toBeCloseTo(t.high / (t.high + t.low), 6);
  });

  it('never blinks with reduced motion', () => {
    expect(steadyLevel({ high: 0.5, low: 0.5 }, true)).toBeCloseTo(0.5, 6);
  });

  it('a one-shot has no steady level', () => {
    expect(steadyLevel({ pulse: 1 }, true)).toBeNull();
  });
});
