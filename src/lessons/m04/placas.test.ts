import { describe, expect, it } from 'vitest';
import { plateCapacitance } from './placas';

describe('parallel plate capacitor', () => {
  it('matches a hand calculation', () => {
    // 8,854e-12 × 0,0016 / 0,008
    expect(plateCapacitance(40, 8, 'ar')).toBeCloseTo(1.7708e-12, 16);
  });

  it('doubles with half the gap, quadruples with twice the side', () => {
    const c = plateCapacitance(25, 8, 'ar');
    expect(plateCapacitance(25, 4, 'ar') / c).toBeCloseTo(2);
    expect(plateCapacitance(50, 8, 'ar') / c).toBeCloseTo(4);
    expect(plateCapacitance(25, 8, 'vidro') / c).toBeCloseTo(7);
  });
});
