import { describe, expect, it } from 'vitest';
import { bathEnergy, feel, flowFor, temperatureRise } from './chuveiro-agua';

describe('shower water', () => {
  it('7.500 W heats 4 L/min by about 27 °C', () => {
    expect(temperatureRise(7500, 4)).toBeCloseTo(26.9, 1);
  });

  it('half the power or twice the flow halves the rise', () => {
    expect(temperatureRise(3750, 4)).toBeCloseTo(temperatureRise(7500, 4) / 2, 6);
    expect(temperatureRise(7500, 8)).toBeCloseTo(temperatureRise(7500, 4) / 2, 6);
  });

  it('flowFor inverts temperatureRise', () => {
    expect(flowFor(7500, temperatureRise(7500, 5))).toBeCloseTo(5, 6);
  });

  it('a 10 min bath at 7.500 W uses 1,25 kWh', () => {
    expect(bathEnergy(7500, 10)).toBeCloseTo(1.25, 6);
  });

  it('describes the water', () => {
    expect(feel(25)).toBe('fria');
    expect(feel(39)).toBe('quente e gostosa');
    expect(feel(47)).toBe('quente demais');
    expect(feel(52)).toContain('escaldar');
  });
});
