import { describe, expect, it } from 'vitest';
import stage from '../../lessons/m23/estagio-de-saida.circuit';
import { LISTEN_RATE, harmonicDistortion, renderListening, type Params } from './render';

const tone = (amplitude: number, classB: boolean): Params => ({
  V1: { signal: 'tom', amplitude, frequency: 440 },
  S1: { closed: classB },
});

describe('listening render', () => {
  it('measures the harmonics of a tone', () => {
    const v = Array.from(
      { length: 3200 },
      (_, k) =>
        Math.sin((2 * Math.PI * 100 * k) / 32000) + 0.1 * Math.sin((2 * Math.PI * 300 * k) / 32000),
    );
    expect(harmonicDistortion(v, 100, 32000)).toBeCloseTo(0.1, 3);
  });

  it('class AB is much cleaner than class B and takes power at rest', () => {
    const b = renderListening(stage, tone(2, true));
    const ab = renderListening(stage, tone(2, false));
    expect(b.distortion!).toBeGreaterThan(0.1);
    expect(ab.distortion!).toBeLessThan(0.03);
    expect(ab.speakerWatts).toBeGreaterThan(b.speakerWatts);
    expect(ab.supplyWatts).toBeGreaterThan(b.supplyWatts);
    expect(ab.pressure.length / LISTEN_RATE).toBeCloseTo(1, 2);
    // Barely any sound, so no distortion figure.
    expect(renderListening(stage, tone(0.5, true)).distortion).toBeUndefined();
  }, 90000);
});
