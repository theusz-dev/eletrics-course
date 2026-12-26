import { describe, expect, it } from 'vitest';
import { droopDeviation, initialRocof, simulateFrequency } from './frequencia';
import {
  breakerVoltage,
  closingCurrent,
  closingVerdict,
  fieldFor,
  onGrid,
  wrapAngle,
} from './gerador';
import { CHECKS, FAULTS, result } from './oficina';
import {
  annualEnergy,
  chooseTurbine,
  findPlant,
  homesSupplied,
  hydroPlant,
  hydroPower,
  monthlyEnergy,
  PLANTS,
  polesFor,
  specificSpeed,
  storedEnergy,
  syncSpeed,
} from './usinas';
import {
  annualWindEnergy,
  BETZ,
  CP_MAX,
  gamma,
  LAMBDA_OPT,
  operatingPoint,
  ratedSpeed,
  sweptArea,
  TYPICAL_TURBINE,
  weibull,
  windAtHeight,
  windPower,
} from './vento';

describe('33.1 energy of a year', () => {
  it('gives the figures the lesson quotes', () => {
    expect(annualEnergy(100, 0.45)).toBeCloseTo(394_200, 0);
    expect(homesSupplied(394_200)).toBeCloseTo(205_312.5, 1);
  });

  it('splits the year along the profile without losing energy', () => {
    for (const p of PLANTS) {
      const months = monthlyEnergy(100, p);
      expect(months).toHaveLength(12);
      expect(months.reduce((a, b) => a + b, 0)).toBeCloseTo(annualEnergy(100, p.capacityFactor), 3);
    }
  });

  it('has rivers and Northeast winds peaking in opposite seasons', () => {
    const hydro = monthlyEnergy(100, findPlant('pch'));
    const wind = monthlyEnergy(100, findPlant('eolica-ne'));
    const peak = (m: number[]) => m.indexOf(Math.max(...m));
    expect(peak(hydro)).toBeLessThan(3);
    expect(peak(wind)).toBeGreaterThanOrEqual(7);
    expect(peak(wind)).toBeLessThanOrEqual(10);
  });
});

describe('33.2 water power', () => {
  it('matches the small hydro plant of the lesson', () => {
    const r = hydroPlant({ head: 60, flow: 20, length: 300, diameter: 2.5 });
    expect(r.velocity).toBeCloseTo(4.07, 2);
    expect(r.loss).toBeCloseTo(1.52, 2);
    expect(r.power / 1e6).toBeCloseTo(10.2, 1);
    const narrow = hydroPlant({ head: 60, flow: 20, length: 300, diameter: 1.5 });
    expect(narrow.loss).toBeCloseTo(19.6, 1);
    expect(narrow.power / 1e6).toBeCloseTo(7.1, 1);
  });

  it('gives Itaipu about 711 MW per unit at 93 %', () => {
    expect(hydroPower(690, 113, 0.93) / 1e6).toBeCloseTo(711, 0);
  });

  it('stores energy in a reservoir', () => {
    expect(storedEnergy(1e9, 100, 0.9)).toBeCloseTo(245_250, 0);
  });
});

describe('33.3 turbines', () => {
  it('chooses the turbine of each preset', () => {
    const pick = (h: number, q: number) => chooseTurbine(h, q, hydroPower(q, h, 0.9));
    expect(pick(113, 690)).toBe('francis');
    expect(pick(400, 4)).toBe('pelton');
    expect(pick(15, 550)).toBe('bulbo');
    expect(pick(25, 200)).toBe('kaplan');
    expect(pick(32, 0.025)).toBe('pelton');
    expect(pick(10, 0.05)).toBe('fluxo-cruzado');
  });

  it('puts Itaipu at 78 poles and 92,3 rpm', () => {
    const p = polesFor('francis', hydroPower(690, 113, 0.9), 113);
    expect(p).toBe(78);
    expect(syncSpeed(p)).toBeCloseTo(92.3, 1);
    expect(syncSpeed(66, 50)).toBeCloseTo(90.9, 1);
    expect(specificSpeed(92.3, 711e6, 113)).toBeCloseTo(211, -1);
  });
});

describe('33.4 synchronous generator', () => {
  it('matches the operating points of the lesson', () => {
    const over = onGrid({ p: 0.8, e: 1.5 });
    expect(over.delta).toBeCloseTo(32.2, 1);
    expect(over.q * 700).toBeCloseTo(188, 0);
    const unity = onGrid({ p: 0.8, e: 1.28 });
    expect(unity.q).toBeCloseTo(0, 2);
    expect(fieldFor(0.8, 0)).toBeCloseTo(1.28, 2);
    const under = onGrid({ p: 0.8, e: 1 });
    expect(under.delta).toBeCloseTo(53.1, 1);
    expect(under.q * 700).toBeCloseTo(-280, 0);
  });

  it('loses synchronism past E·V/X', () => {
    expect(onGrid({ p: 0.8, e: 0.79 }).stable).toBe(false);
    expect(onGrid({ p: 1.2, e: 1.1 }).stable).toBe(false);
    expect(onGrid({ p: 0.78, e: 0.79 }).stable).toBe(true);
  });
});

describe('33.5 synchronising', () => {
  it('gives the closing currents of the lesson', () => {
    expect(closingCurrent(1, 180)).toBeCloseTo(8, 6);
    expect(closingCurrent(1, 10)).toBeCloseTo(0.7, 1);
    expect(closingCurrent(1.05, 0)).toBeCloseTo(0.2, 6);
    expect(breakerVoltage(1, 60)).toBeCloseTo(1, 6);
  });

  it('judges the closing', () => {
    expect(closingVerdict({ vg: 1.02, angle: 5, slip: 0.05 })).toBe('ok');
    expect(closingVerdict({ vg: 1, angle: 20, slip: 0.05 })).toBe('tranco');
    expect(closingVerdict({ vg: 1, angle: 5, slip: 0.3 })).toBe('tranco');
    expect(closingVerdict({ vg: 0.95, angle: 150, slip: 0 })).toBe('desastre');
    expect(wrapAngle(350)).toBe(-10);
    expect(wrapAngle(-190)).toBe(170);
  });
});

describe('33.6 grid frequency', () => {
  it('matches the trip of 3.000 MW the lesson describes', () => {
    const r = simulateFrequency();
    expect(r.rocof).toBeCloseTo(-0.28, 2);
    expect(r.rocof).toBeCloseTo(initialRocof(3000, 80_000, 4), 6);
    expect(r.nadir).toBeCloseTo(59.55, 1);
    expect(r.nadirTime).toBeGreaterThan(3);
    expect(r.nadirTime).toBeLessThan(4.5);
    expect(r.shed).toBe(0);
    expect(r.final).toBeGreaterThan(59.93);
  });

  it('settles at the droop deviation without the AGC', () => {
    const r = simulateFrequency({ agc: false });
    expect(droopDeviation(3000, 80_000)).toBeCloseTo(-0.107, 3);
    expect(r.final - 60).toBeCloseTo(droopDeviation(3000, 80_000), 2);
  });

  it('falls faster and deeper with less inertia or less reserve', () => {
    const base = simulateFrequency();
    expect(simulateFrequency({ h: 2 }).nadir).toBeLessThan(base.nadir - 0.15);
    expect(simulateFrequency({ reserve: 0.02 }).nadir).toBeLessThan(base.nadir - 0.25);
  });

  it('sheds load when a big loss drags the frequency below 58,5 Hz', () => {
    expect(simulateFrequency({ loss: 6000 }).shed).toBe(0);
    expect(simulateFrequency({ loss: 8000 }).shed).toBeGreaterThan(0);
  });
});

describe('33.9 synthetic inertia', () => {
  it('matches the figures of the lesson', () => {
    const sixty = simulateFrequency({ converterShare: 0.6 });
    expect(sixty.hEff).toBeCloseTo(1.6, 6);
    expect(sixty.rocof).toBeCloseTo(-0.7, 2);
    expect(sixty.nadir).toBeCloseTo(58.9, 1);
    expect(sixty.shed).toBe(0);
    expect(simulateFrequency({ converterShare: 0.8 }).shed).toBeGreaterThan(0);
    const fast = simulateFrequency({ converterShare: 0.6, ffr: true });
    expect(fast.nadir).toBeCloseTo(59.5, 1);
    expect(simulateFrequency({ converterShare: 0.8, ffr: true }).shed).toBe(0);
  });
});

describe('33.7 and 33.8 wind', () => {
  it('has the rotor the lesson describes', () => {
    expect(BETZ).toBeCloseTo(0.593, 3);
    expect(LAMBDA_OPT).toBeCloseTo(8, 0);
    expect(CP_MAX).toBeCloseTo(0.48, 2);
    expect(CP_MAX).toBeLessThan(BETZ);
  });

  it('gives the power in the wind', () => {
    expect(windPower(10, sweptArea(150)) / 1e6).toBeCloseTo(10.8, 1);
    expect(windPower(12, 1) / windPower(6, 1)).toBeCloseTo(8, 6);
    expect(windAtHeight(6, 10, 120)).toBeCloseTo(8.5, 1);
  });

  it('walks through the control regions', () => {
    const t = TYPICAL_TURBINE;
    expect(ratedSpeed(t)).toBeCloseTo(10.1, 1);
    expect(operatingPoint(t, 2).region).toBe('parada');
    expect(operatingPoint(t, 8).region).toBe('otimo');
    expect(operatingPoint(t, 8).power / 1e6).toBeCloseTo(2.5, 1);
    expect(operatingPoint(t, 9.8).region).toBe('rotacao-maxima');
    const strong = operatingPoint(t, 15);
    expect(strong.region).toBe('passo');
    expect(strong.power).toBeCloseTo(5e6, 0);
    expect(strong.pitch).toBeCloseTo(24, 0);
    expect(strong.rpm).toBeCloseTo(9.5, 1);
    expect(operatingPoint(t, 26).region).toBe('bandeira');
  });

  it('gives the yearly energy and capacity factors of the lesson', () => {
    expect(gamma(5)).toBeCloseTo(24, 9);
    let total = 0;
    for (let v = 0.05; v < 40; v += 0.1) total += weibull(v, 8, 3) * 0.1;
    expect(total).toBeCloseTo(1, 3);
    const ne = annualWindEnergy(TYPICAL_TURBINE, 8, 3);
    expect(ne.capacityFactor).toBeCloseTo(0.53, 2);
    expect(ne.energy / 1000).toBeCloseTo(23.4, 1);
    expect(annualWindEnergy(TYPICAL_TURBINE, 7, 2).capacityFactor).toBeCloseTo(0.41, 2);
    expect(annualWindEnergy(TYPICAL_TURBINE, 6, 2).capacityFactor).toBeCloseTo(0.31, 2);
    expect(annualWindEnergy(TYPICAL_TURBINE, 8, 2).capacityFactor).toBeCloseTo(0.5, 2);
    const small = { ...TYPICAL_TURBINE, diameter: 100 };
    expect(annualWindEnergy(small, 8, 3).capacityFactor).toBeCloseTo(0.29, 2);
  });
});

describe('33.10 micro hydro workshop', () => {
  it('has distinct faults whose results point to real checks', () => {
    const ids = new Set(CHECKS.map((c) => c.id));
    expect(new Set(FAULTS.map((f) => f.id)).size).toBe(FAULTS.length);
    for (const f of FAULTS) {
      expect(Object.keys(f.results).length).toBeGreaterThan(0);
      for (const k of Object.keys(f.results)) expect(ids.has(k)).toBe(true);
    }
  });

  it('falls back to the normal reading', () => {
    const f = FAULTS.find((x) => x.id === 'mancal')!;
    expect(result(f, 'frequencia')).toBe('60 Hz e 220 V');
    expect(result(f, 'mancais')).toContain('85 °C');
  });

  it('gives the farm plant about 5 kW', () => {
    const r = hydroPlant({ head: 32, flow: 0.025, length: 120, diameter: 0.15 });
    expect(r.loss).toBeCloseTo(1.2, 1);
    expect(hydroPower(0.025, r.netHead, 0.65) / 1000).toBeCloseTo(4.9, 1);
  });
});
