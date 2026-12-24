import { describe, expect, it } from 'vitest';
import type { ParamValue } from '../contract';
import { STC, TYPICAL_MODULE, moduleVoltage, type PvConditions } from '../models/photovoltaic';
import { loop, runFor } from './utils';

/** One panel into a resistor: its readouts in steady state. */
function one(params: Record<string, ParamValue>, resistance: number) {
  const { frame } = runFor(
    loop('painel', [
      { id: 'P1', type: 'solar-panel', params },
      { id: 'R1', type: 'resistor', params: { resistance, watts: 5000 } },
    ]),
    0.02,
  );
  return (key: string) => frame.readouts[key] as number;
}

describe('solar-panel', () => {
  it('matches the label of a typical 330 W module: Voc 40,6 V, Isc 10,4 A, 33,7 V × 9,8 A', () => {
    expect(one({}, 1e7)('P1.voltage')).toBeCloseTo(40.6, 1);
    expect(one({}, 1e-3)('P1.current')).toBeCloseTo(10.4, 1);
    const mpp = one({}, 33.7 / 9.8);
    expect(mpp('P1.voltage')).toBeCloseTo(33.7, 0);
    expect(mpp('P1.power')).toBeCloseTo(330, -1);
    expect(mpp('P1.bypassed')).toBe(0);
  });

  it('gives half the current with half the light, and less voltage when hot', () => {
    expect(one({ irradiance: 500 }, 1e-3)('P1.current')).toBeCloseTo(5.2, 1);
    expect(one({ irradiance: 500 }, 1e7)('P1.voltage')).toBeCloseTo(39.3, 1);
    expect(one({ temperature: 60 }, 1e7)('P1.voltage')).toBeCloseTo(36.8, 1);
  });

  it('is dark at night', () => {
    const r = one({ irradiance: 0 }, 10);
    expect(Math.abs(r('P1.voltage'))).toBeLessThan(1e-3);
  });

  it('bypasses the shaded group, and heats the cell when there is no diode', () => {
    const shaded = { shade: 1, shadedGroups: 1 };
    const withDiode = one(shaded, 22 / 9.8);
    expect(withDiode('P1.bypassed')).toBe(1);
    expect(withDiode('P1.power')).toBeCloseTo(215, -1);
    expect(withDiode('P1.hotspot')).toBeLessThan(40);
    const without = one({ ...shaded, bypass: false }, 22 / 9.8);
    expect(without('P1.bypassed')).toBe(0);
    expect(without('P1.hotspot')).toBeGreaterThan(80);
  });

  it('solves the same curve as the model used for plotting', () => {
    const cases: PvConditions[] = [
      STC,
      { ...STC, irradiance: 300, temperature: 55 },
      { ...STC, shade: 1, shadedGroups: 1 },
      { ...STC, shade: 0.6, shadedGroups: 2 },
      { ...STC, shade: 1, shadedGroups: 1, bypass: false },
    ];
    for (const c of cases)
      for (const resistance of [0.5, 2, 3.4, 8, 40]) {
        const r = one({ ...c }, resistance);
        const curve = moduleVoltage(TYPICAL_MODULE, c, r('P1.current'));
        expect(curve.v).toBeCloseTo(r('P1.voltage'), 1);
        expect(curve.bypassed).toBe(r('P1.bypassed'));
      }
  });
});
