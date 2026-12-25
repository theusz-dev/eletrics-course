import { describe, expect, it } from 'vitest';
import { open } from './arc';
import { balanceCells, cellVoltage, cycle } from './bms';
import { balance, generation, monthlyBill } from './day';
import { hours, houseAmps, managed } from './demand';
import { efficiency, run, startAt, stringOf } from './mppt';
import { capacityFor, week } from './offgrid';
import { plan } from './planner';

/** The numbers lessons 20.3 to 20.9 quote. */
describe('20.3 MPPT and inverter', () => {
  const settle = (shaded: number) => {
    const curve = stringOf(8, shaded);
    return { curve, t: run(curve, startAt(curve, curve.voc - 2), 100) };
  };

  it('finds the maximum of an unshaded string', () => {
    const { curve, t } = settle(0);
    expect(curve.mpp.p).toBeCloseTo(2473, -1);
    expect(t.p).toBeGreaterThan(curve.mpp.p - 30);
  });

  it('gets stuck on the small peak with four panels shaded', () => {
    const { curve, t } = settle(4);
    expect(t.p).toBeCloseTo(464, -1);
    expect(curve.mpp.p).toBeCloseTo(1179, -1);
  });

  it('the inverter is about 97 % efficient, less at low power', () => {
    expect(efficiency(2000)).toBeCloseTo(0.973, 2);
    expect(efficiency(100)).toBeCloseTo(0.87, 2);
  });
});

describe('20.4 grid day', () => {
  const day = balance(generation(2.64, 4.74));

  it('about 10 kWh generated, 3,9 used at once', () => {
    expect(day.generated).toBeCloseTo(10, 1);
    expect(day.self).toBeCloseTo(3.85, 1);
  });

  it('the bill falls to the availability cost', () => {
    expect(monthlyBill(day.bought * 30, day.injected * 30, 2026)).toBe(50);
    expect(monthlyBill(300, 0, 2026)).toBe(300);
    expect(monthlyBill(300, 300, 2026)).toBeCloseTo(54, 5);
  });
});

describe('20.5 off grid week', () => {
  it('runs out with the small system, not with the larger one', () => {
    expect(week(1.32, 5, false).some((d) => d.missing > 0)).toBe(true);
    expect(week(1.98, 10, false).every((d) => d.missing === 0)).toBe(true);
    expect(Math.min(...week(1.98, 10, false).map((d) => d.soc))).toBeCloseTo(0.24, 2);
    expect(Math.min(...week(1.98, 10, true).map((d) => d.soc))).toBeCloseTo(0.49, 2);
  });

  it('sizes a bank', () => {
    expect(capacityFor(4.5, 2, 0.9)).toBeCloseTo(10, 5);
  });
});

describe('20.6 cells', () => {
  const start = [0.5, 0.5, 0.65, 0.5];

  it('without a BMS one cell goes far past 3,65 V', () => {
    const r = cycle(start, true, false);
    expect(r.stop).toBe('pack');
    expect(cellVoltage(r.soc[2]!)).toBeGreaterThan(3.9);
  });

  it('the BMS cuts at the limit, and balancing evens the cells', () => {
    const r = cycle(start, true, true);
    expect(r.stop).toBe('bms');
    expect(cellVoltage(r.soc[2]!)).toBeLessThan(3.68);
    expect(new Set(balanceCells(r.soc)).size).toBe(1);
  });
});

describe('20.7 arc', () => {
  it('AC goes out within one half cycle; high DC voltage lasts far longer', () => {
    expect(open('ac', 220, 1).off! - 4).toBeCloseTo(4.4, 0);
    expect(open('dc', 340, 1).off! - 4).toBeCloseTo(63, 0);
    expect(open('dc', 48, 1).off! - 4).toBeCloseTo(4.7, 0);
  });
});

describe('20.8 demand', () => {
  it('shower and car do not fit 50 A together, management reduces the car', () => {
    const house = houseAmps(['base', 'chuveiro']);
    expect(house).toBeCloseTo(28.6, 1);
    expect(house + 32).toBeGreaterThan(50);
    expect(managed(house, 50, 32)).toBe(21);
    expect(managed(48, 50, 32)).toBe(0);
    expect(hours(24, 32)).toBeCloseTo(3.8, 1);
  });
});

describe('20.9 planner', () => {
  it('plans the 300 kWh house and a large one', () => {
    const base = { city: 'sao-paulo', facing: 0, tilt: 20, connection: 'bi' as const };
    expect(plan({ ...base, monthly: 300 })).toMatchObject({
      panels: 7,
      inverter: 2,
      strings: [7],
      fits: true,
    });
    const big = plan({ city: 'curitiba', facing: 90, tilt: 20, monthly: 900, connection: 'tri' });
    expect(big).toMatchObject({ panels: 24, strings: [12, 12], fits: true });
  });
});
