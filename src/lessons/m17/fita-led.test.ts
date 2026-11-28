import { describe, expect, it } from 'vitest';
import { size } from './fita-led';

const base = {
  voltage: 12 as const,
  wattsPerMeter: 14.4,
  length: 5,
  cableLength: 3,
  cableSection: 0.75,
  duty: 1,
  bothEnds: false,
};

describe('LED strip sizing (17.3)', () => {
  it('quotes the numbers of the worked example', () => {
    const r = size(base);
    expect(r.power).toBeCloseTo(72, 6);
    // 72 W × 1,2 = 86,4 W → the 100 W supply, sized on the nominal 6 A
    expect(r.supply).toBe(100);
    // 2 × 0,0172 × 3 / 0,75 = 0,1376 Ω
    expect(r.cableOhms).toBeCloseTo(0.1376, 4);
    // The dimmer far end draws less: about 3,9 A, 0,54 V in the cable, 1 V along the strip
    expect(r.current).toBeCloseTo(3.93, 1);
    expect(r.cableDrop).toBeCloseTo(0.54, 1);
    expect(r.endVoltage).toBeCloseTo(10.5, 1);
    expect(r.startBrightness).toBeCloseTo(0.82, 1);
    expect(r.endBrightness).toBeCloseTo(0.49, 1);
  });

  it('gets most of the brightness back with 24 V, a thicker cable and both ends', () => {
    const r = size({ ...base, voltage: 24, cableSection: 1.5, bothEnds: true });
    expect(r.endBrightness).toBeGreaterThan(0.9);
  });

  it('keeps a 24 V strip much more even', () => {
    const r = size({ ...base, voltage: 24 });
    expect(r.startBrightness).toBeCloseTo(0.94, 1);
    expect(r.endBrightness).toBeCloseTo(0.83, 1);
  });

  it('scales the average power with the duty cycle', () => {
    expect(size({ ...base, duty: 0.25 }).dimmedPower).toBeCloseTo(18, 6);
  });

  it('has no single supply for a very long strip', () => {
    expect(size({ ...base, wattsPerMeter: 19.2, length: 25 }).supply).toBeNull();
  });
});
