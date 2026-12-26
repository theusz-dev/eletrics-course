import { describe, expect, it } from 'vitest';
import { cycleLife, runBattery } from './bateria';
import { cellPower, powerBudget } from './energia';
import { dishGain, downlink, fspl } from './enlace';
import { RECEIVER, fix, pseudoranges, solveClock, TRUE_CLOCK_US } from './gnss';
import { CHECKS, FAULTS, result } from './oficina';
import { eclipseFraction, passDuration, period, slantRange, speed, summary } from './orbita';
import { intermediate, pointingFrom } from './parabolica';
import { pass } from './passagem';
import { inSaa, simulateDay, upsets } from './radiacao';

describe('31.1 orbits', () => {
  it('gives the periods and times the lesson quotes', () => {
    expect(period(500) / 60).toBeCloseTo(94.5, 1);
    expect(period(800) / 60).toBeCloseTo(100.7, 1);
    expect(speed(500)).toBeCloseTo(7.62, 2);
    expect(speed(500) * 3600).toBeGreaterThan(27400);
    expect((eclipseFraction(500) * period(500)) / 60).toBeCloseTo(35.7, 1);
    expect(summary(500).orbitsPerDay).toBeCloseTo(15.2, 1);
    expect(summary(500).passMin).toBeCloseTo(7.4, 1);
    expect(summary(20200).periodMin / 60).toBeCloseTo(12, 0);
    expect(summary(35786).passMin).toBe(Infinity);
    expect(summary(35786).roundTripMs).toBeCloseTo(238.7, 0);
    expect(summary(500).roundTripMs).toBeCloseTo(3.3, 1);
  });

  it('stays in the sun all orbit at a high beta angle', () => {
    expect(eclipseFraction(500, 75)).toBe(0);
    expect(eclipseFraction(500, 30)).toBeLessThan(eclipseFraction(500, 0));
  });
});

describe('31.2 solar power', () => {
  it('matches the worked example', () => {
    expect(cellPower('tripla')).toBeCloseTo(1.07, 2);
    const b = powerBudget({
      config: '3u',
      cell: 'tripla',
      attitude: 'girando',
      hKm: 500,
      loadW: 4,
    });
    expect(b.sunW).toBeCloseTo(7.3, 1);
    expect(b.averageW).toBeCloseTo(4.5, 1);
    expect(b.eclipseFraction).toBeCloseTo(0.38, 2);
    expect(
      powerBudget({ config: '3u', cell: 'silicio', attitude: 'girando', hKm: 500, loadW: 4 })
        .averageW,
    ).toBeCloseTo(2.3, 1);
    const wings = powerBudget({
      config: '3u-asas',
      cell: 'tripla',
      attitude: 'apontado',
      hKm: 500,
      loadW: 4,
    });
    expect(wings.sunW).toBeCloseTo(31.8, 1);
    expect(wings.averageW).toBeCloseTo(19.8, 1);
  });
});

describe('31.3 battery', () => {
  it('follows the cycle rule', () => {
    expect(cycleLife(0.25)).toBeCloseTo(16000, -1);
    expect(cycleLife(1)).toBe(1000);
  });

  it('gives the depths and lives the lesson quotes', () => {
    const base = { sunW: 7.3, loadW: 4, hKm: 500 };
    const b20 = runBattery({ ...base, capacityWh: 20 });
    expect(b20.dod).toBeCloseTo(0.12, 2);
    expect(b20.lifeYears).toBeGreaterThan(12);
    expect(b20.cyclesPerYear).toBeCloseTo(5560, -1);
    expect(runBattery({ ...base, capacityWh: 10 }).dod).toBeCloseTo(0.24, 2);
    expect(runBattery({ ...base, capacityWh: 10 }).lifeYears).toBeCloseTo(3.2, 1);
    expect(runBattery({ ...base, capacityWh: 40 }).lifeYears).toBeGreaterThan(30);
    const short = runBattery({ ...base, capacityWh: 20, loadW: 5 });
    expect(short.balanceWh).toBeLessThan(0);
    // It runs down orbit after orbit.
    expect(short.soc.at(-1)!).toBeLessThan(0.7);
  });
});

describe('31.5 downlink', () => {
  const base = {
    band: 'uhf',
    satAntenna: 'dipolo',
    station: 'yagi',
    txW: 1,
    hKm: 500,
    elevationDeg: 10,
    rateBps: 9600,
  } as const;

  it('matches the worked example', () => {
    expect(slantRange(500, 10)).toBeCloseTo(1695, 0);
    expect(fspl(1695, 437)).toBeCloseTo(149.8, 1);
    const r = downlink(base);
    expect(r.received).toBeCloseTo(-109.8, 1);
    expect(r.noiseDensity).toBeCloseTo(-171.6, 1);
    expect(r.ebn0).toBeCloseTo(22, 1);
    expect(r.margin).toBeCloseTo(12, 1);
    expect((9600 * passDuration(500, 10)) / 8 / 1000).toBeCloseTo(531, -1);
  });

  it('shows what the explore section says', () => {
    expect(downlink({ ...base, station: 'vertical' }).margin).toBeCloseTo(-1, 1);
    expect(downlink({ ...base, station: 'vertical', elevationDeg: 90 }).margin).toBeCloseTo(9.6, 1);
    expect(downlink({ ...base, rateBps: 100e3 }).margin).toBeCloseTo(1.8, 1);
    const x = {
      ...base,
      band: 'x',
      satAntenna: 'patch',
      station: 'parabolica',
      txW: 2,
      rateBps: 10e6,
    } as const;
    expect(downlink(x).margin).toBeCloseTo(-1, 1);
    expect(downlink({ ...x, elevationDeg: 25 }).ok).toBe(true);
    expect(downlink({ ...x, elevationDeg: 20 }).ok).toBe(false);
    expect(downlink({ ...x, elevationDeg: 30 }).margin).toBeCloseTo(4.4, 1);
    expect(dishGain(3, 437)).toBeCloseTo(20.2, 1);
    expect(dishGain(3, 8200)).toBeCloseTo(45.6, 1);
  });
});

describe('31.6 passes', () => {
  it('gives the Doppler the lesson quotes', () => {
    const p60 = pass(500, 60, 437);
    expect(p60.durationS / 60).toBeCloseTo(11.5, 1);
    expect(p60.maxDopplerHz / 1000).toBeCloseTo(10.2, 1);
    expect(p60.maxRateHzS).toBeCloseTo(137, 0);
    expect(pass(500, 90, 437).maxRateHzS).toBeCloseTo(157, 0);
    expect(pass(500, 10, 437).maxRateHzS).toBeCloseTo(45, 0);
    expect(pass(500, 10, 437).durationS / 60).toBeCloseTo(9, 0);
    expect(pass(500, 60, 137.9).maxDopplerHz / 1000).toBeCloseTo(3.2, 1);
    expect(pass(500, 60, 2200).maxDopplerHz / 1000).toBeGreaterThan(50);
    const top = pass(500, 60, 437).points[60]!;
    expect(top.elevationDeg).toBeCloseTo(60, 0);
    expect(top.dopplerHz).toBeCloseTo(0, 3);
  });
});

describe('31.7 dish pointing', () => {
  it('points where the lesson says', () => {
    const sp = pointingFrom('sao-paulo', -70);
    expect(sp.azimuthDeg).toBeCloseTo(313, 0);
    expect(sp.elevationDeg).toBeCloseTo(52, 0);
    const poa = pointingFrom('porto-alegre', -70);
    expect(poa.azimuthDeg).toBeCloseTo(326, 0);
    expect(poa.elevationDeg).toBeCloseTo(49, 0);
    expect(pointingFrom('manaus', -70).elevationDeg).toBeCloseTo(78, 0);
    expect(pointingFrom('recife', -70).elevationDeg).toBeCloseTo(48, 0);
    // A satellite east of São Paulo is seen to the north-east.
    expect(pointingFrom('sao-paulo', -30).azimuthDeg).toBeLessThan(60);
    expect(intermediate(11900, 10600)).toBe(1300);
    expect(intermediate(3900, 5150)).toBe(1250);
  });
});

describe('31.8 GNSS', () => {
  it('meets at the true clock error', () => {
    expect(pseudoranges()).toHaveLength(3);
    expect(solveClock()).toBeCloseTo(TRUE_CLOCK_US, 2);
    const right = fix(TRUE_CLOCK_US);
    expect(right.spreadKm).toBeLessThan(0.01);
    expect(right.estimate[1]).toBeCloseTo(RECEIVER[1], 1);
    expect(fix(0).spreadKm).toBeCloseTo(24, 0);
    expect(fix(0).errorKm).toBeCloseTo(31, 0);
    expect(fix(50).spreadKm).toBeCloseTo(10, 0);
  });
});

describe('31.9 radiation', () => {
  it('concentrates upsets in the anomaly', () => {
    expect(inSaa(94.5 + 5)).toBe(true);
    expect(inSaa(5)).toBe(false);
    const day = upsets(1);
    const inside = day.filter((u) => inSaa(u.minute)).length;
    expect(inside / day.length).toBeGreaterThan(0.4);
  });

  it('gives the counts the lesson quotes', () => {
    expect(simulateDay('nenhuma', 'nunca')).toMatchObject({ lost: 118 });
    expect(simulateDay('nenhuma', 'nunca').upsets).toHaveLength(159);
    expect(simulateDay('nenhuma', 'minuto').lost).toBe(118);
    expect(simulateDay('edac', 'nunca').lost).toBe(32);
    expect(simulateDay('edac', 'hora').lost).toBe(6);
    expect(simulateDay('edac', 'minuto').lost).toBe(0);
    expect(simulateDay('tmr', 'nunca').upsets).toHaveLength(449);
    expect(simulateDay('tmr', 'nunca').lost).toBe(7);
    expect(simulateDay('tmr', 'hora').lost).toBe(0);
  });
});

describe('31.10 workshop', () => {
  it('gives every fault a symptom and at least one telling check', () => {
    expect(FAULTS).toHaveLength(7);
    for (const f of FAULTS) {
      const telling = CHECKS.filter((c) => result(f, c.id) !== c.normal);
      expect(telling.length, f.id).toBeGreaterThan(0);
      for (const id of Object.keys(f.results))
        expect(
          CHECKS.some((c) => c.id === id),
          id,
        ).toBe(true);
    }
    const cable = FAULTS.find((f) => f.id === 'cabo-aberto')!;
    expect(result(cable, 'piso')).toMatch(/não muda/);
    expect(result(cable, 'previsao')).toMatch(/62°/);
  });
});
