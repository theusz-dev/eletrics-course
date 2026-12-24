import { describe, expect, it } from 'vitest';
import { arrayCurve, checkInverter, type ArrayConfig } from './strings';

const base: ArrayConfig = {
  series: 8,
  parallel: 1,
  irradiance: 1000,
  temperature: 25,
  shaded: 0,
  bypass: true,
};
const curve = (over: Partial<ArrayConfig> = {}) => arrayCurve({ ...base, ...over });
const tone = (over: Partial<ArrayConfig> = {}) => checkInverter({ ...base, ...over }).tone;

/** The numbers lesson 20.2 quotes. */
describe('20.2 strings', () => {
  it('eight in series: 2.644 W at 270 V', () => {
    expect(curve().mpp.p).toBeCloseTo(2644, -1);
    expect(curve().mpp.v).toBeCloseTo(270, 0);
    expect(curve({ temperature: 10 }).voc).toBeCloseTo(337.5, 0);
    expect(curve({ temperature: 70 }).mpp.v).toBeCloseTo(229, 0);
  });

  it('shade costs one panel at a time when the diodes are there', () => {
    expect(curve({ shaded: 1 }).mpp.p).toBeCloseTo(2300, -2);
    expect(curve({ shaded: 2 }).mpp.p).toBeCloseTo(1950, -2);
  });

  it('flags the inverter limits', () => {
    expect(tone()).toBe('ok');
    expect(tone({ series: 16 })).toBe('danger');
    expect(curve({ series: 16, temperature: 10 }).voc).toBeGreaterThan(670);
    expect(tone({ series: 2 })).not.toBe('ok');
    expect(tone({ series: 3 })).not.toBe('ok');
    expect(tone({ series: 4, parallel: 2 })).not.toBe('ok');
  });
});
