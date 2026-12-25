/** The numbers lessons 25.1 to 25.9 quote, checked on the models behind the widgets. */
import { describe, expect, it } from 'vitest';
import { buildCase } from './bancada';
import { averageTorque, decode, readHall, STEPS, wheelKmh, noLoadRpm } from './bldc';
import { BMS_AMPS, agedPack, bmsCheck, freshPack, groupVoltages, ride } from './bms';
import { buildPack, midSlope } from './cells';
import { fmt } from './fmt';
import { chargeCurve, cycleLife } from './charge';
import { dutyToAmps, session } from './pilot';
import { brake } from './regen';
import { simulate } from './thermal';

describe('25.1: chemistries', () => {
  it('NMC moves about 0,4 V between 20 and 80 %, LFP little more than 0,1 V', () => {
    expect(midSlope('nmc')).toBeCloseTo(0.4, 1);
    expect(midSlope('lfp')).toBeGreaterThan(0.1);
    expect(midSlope('lfp')).toBeLessThan(0.15);
  });
});

describe('25.2: building a pack', () => {
  it('10S4P of 18650 is 36 V, 12 Ah and 432 Wh', () => {
    const p = buildPack(10, 4, '18650');
    expect(p.nominal).toBeCloseTo(36);
    expect(p.ah).toBeCloseTo(12);
    expect(p.wh).toBeCloseTo(432);
    expect(p.full).toBeCloseTo(42);
  });

  it('13S4P of 21700 is 936 Wh and 60 A', () => {
    const p = buildPack(13, 4, '21700');
    expect(p.wh).toBeCloseTo(936);
    expect(p.amps).toBe(60);
  });
});

describe('25.3 and 25.9: the weak group', () => {
  it('a weak group cuts the pack on a hill with charge left in the others', () => {
    let pack = agedPack(6, 0.6, 3);
    for (let k = 0; k < 4; k++) {
      const total = groupVoltages(pack, 0).reduce((a, b) => a + b, 0);
      const ah = ((400 / 22) * 3) / total;
      pack = pack.map((g) => ({ ...g, q: g.q - ah }));
    }
    const total = groupVoltages(pack, 0).reduce((a, b) => a + b, 0);
    expect(bmsCheck(pack, 400 / total)).toBeNull();
    expect(bmsCheck(pack, 1100 / total)).toBe('low');
    expect(1100 / total).toBeLessThan(BMS_AMPS);
    expect(pack[0]!.q / pack[0]!.ah).toBeGreaterThan(0.5);
  });

  it('the weak pack delivers about 60 % of a healthy one', () => {
    const ratio = ride(agedPack(6, 0.6, 3), 10).wh / ride(freshPack(), 10).wh;
    expect(ratio).toBeGreaterThan(0.55);
    expect(ratio).toBeLessThan(0.65);
  });

  it('bench cases read as the lesson says', () => {
    const weak = buildCase('grupo');
    expect(weak.readings.total).toBe(fmt(38.7, 'V', 1));
    expect(weak.wh).toBeGreaterThan(240);
    expect(weak.wh).toBeLessThan(250);
    expect(buildCase('freio').wh).toBeGreaterThan(420);
    expect(buildCase('carregador').readings.carregador).toBe(fmt(40.1, 'V', 1));
    const sag = (c: ReturnType<typeof buildCase>, i: number) =>
      groupVoltages(c.pack, 0)[i]! - groupVoltages(c.pack, 25)[i]!;
    expect(sag(weak, 6)).toBeCloseTo(0.68, 1);
    expect(sag(weak, 0)).toBeCloseTo(0.22, 1);
  });
});

describe('25.4: CC/CV', () => {
  it('at 2 C reaches 80 % in about 20 min', () => {
    const c = chargeCurve(2);
    expect(c.to80).toBeGreaterThan(17);
    expect(c.to80).toBeLessThan(24);
  });

  it('stopping at 4,1 V leaves about 7 % out and doubles the cycles', () => {
    expect(chargeCurve(0.5, 4.1).final).toBeCloseTo(0.93, 1);
    const a = cycleLife({ depth: 1, target: 4.2, celsius: 25, rate: 0.5 });
    const b = cycleLife({ depth: 1, target: 4.1, celsius: 25, rate: 0.5 });
    expect(b / a).toBeCloseTo(2, 1);
  });
});

describe('25.5: commutation', () => {
  it('every step has a unique code and a stuck sensor costs a third of the torque', () => {
    expect(new Set(STEPS.map((s) => s.hall.join(''))).size).toBe(6);
    expect(averageTorque(null)).toBe(1);
    expect(averageTorque(1, 0)).toBeCloseTo(2 / 3, 2);
    expect(STEPS.some((_, i) => decode(readHall(i, 1, 0)) === null)).toBe(true);
  });

  it('kv 9 on 36 V with a 26-inch wheel is about 40 km/h', () => {
    expect(wheelKmh(noLoadRpm(36, 9), 26)).toBeCloseTo(40, -0.5);
  });
});

describe('25.6: regeneration', () => {
  it('a bicycle stop gives back under half a watt-hour, a car stop about 45 Wh', () => {
    const bike = brake({ kg: 110, kmh: 25, seconds: 5, volts: 36, maxAmps: 20 });
    expect(bike.recoveredWh).toBeLessThan(0.5);
    const car = brake({ kg: 1800, kmh: 60, seconds: 8, volts: 400, maxAmps: 200 });
    expect(car.recoveredWh).toBeCloseTo(45, 0);
    expect(brake({ kg: 1800, kmh: 60, seconds: 8, volts: 400, maxAmps: 0 }).motorShare).toBe(0);
  });
});

describe('25.7: control pilot', () => {
  it('maps duty to current as IEC 61851-1', () => {
    expect(dutyToAmps(0.5)).toBeCloseTo(30);
    expect(dutyToAmps(0.1)).toBeCloseTo(6);
    expect(dutyToAmps(0.05)).toBeNull();
  });

  it('the smallest limit wins', () => {
    const base = { duty: 0.53, cableAmps: 32, phases: 1 as const, kwh: 30 };
    expect(session({ ...base, onboardKw: 7.4 }).limit).toBe('estacao');
    expect(session({ ...base, onboardKw: 3.7 }).amps).toBeCloseTo(16.8, 1);
    expect(session({ ...base, cableAmps: 20, onboardKw: 7.4 }).limit).toBe('cabo');
  });
});

describe('25.8: thermal runaway', () => {
  it('15 A settles, 20 A runs away in about 35 min', () => {
    expect(simulate({ amps: 15 }).runaway).toBe(false);
    const r = simulate({ amps: 20 });
    expect(r.runaway).toBe(true);
    expect((r.seconds ?? 0) / 60).toBeCloseTo(35, -1);
  });

  it('an 8 W internal short settles near 110 °C, 10 W runs away', () => {
    const a = simulate({ amps: 5, shortWatts: 8 });
    expect(a.runaway).toBe(false);
    expect(a.peak).toBeGreaterThan(100);
    expect(a.peak).toBeLessThan(125);
    expect(simulate({ amps: 5, shortWatts: 10 }).runaway).toBe(true);
  });
});
