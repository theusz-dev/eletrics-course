import { describe, expect, it } from 'vitest';
import type { CircuitDoc } from '../../engine/contract';
import { Simulator } from '../../engine/analysis/simulator';
import { HAIR, LEVELS, blownUp, timesSmallerThanHair } from './escala';
import { STEPS, masksUntil } from './fluxo-cmos';
import {
  IONS,
  WAFER_300_AREA,
  concentration,
  findIon,
  implantTime,
  junctionDepth,
  peak,
  range,
} from './implantacao';
import { findLayer, currentDensity, resistivity, wireDelay, wireResistance } from './interconexao';
import inversor from './inversor-cmos.circuit';
import { moore, scale } from './escalonamento';
import {
  aerialImage,
  contrast,
  exposuresNeeded,
  findSource,
  k1For,
  resolution,
  SOURCES,
} from './litografia';
import nand from './porta-nand.circuit';
import { impurities, purityText, verdict } from './pureza';
import { evaluate, gateName, truthTable } from './redes-cmos';
import { costPerGoodDie, grossDiesEstimate, placeDies, poissonYield, waferMap } from './rendimento';

function dc(doc: CircuitDoc, set: Record<string, number>) {
  const sim = new Simulator(doc);
  for (const [k, v] of Object.entries(set)) {
    const [id, param] = k.split('.') as [string, string];
    sim.setParam(id, param, v);
  }
  sim.refresh();
  sim.step();
  return sim.frame().readouts;
}

describe('35.1 scale', () => {
  it('orders the levels from the wafer down to the atoms', () => {
    for (let i = 1; i < LEVELS.length; i++)
      expect(LEVELS[i]!.size).toBeLessThan(LEVELS[i - 1]!.size);
    expect(HAIR / 50e-9).toBe(1400);
    expect(timesSmallerThanHair(50e-9)).toBeCloseTo(1400, 6);
    // Transistor blown up to a grain of rice: the chip becomes 1,2 km wide.
    expect(blownUp(0.012)).toBeCloseTo(1200, 6);
  });
});

describe('35.2 CMOS inverter', () => {
  it('swings rail to rail and draws current only halfway', () => {
    const low = dc(inversor, { 'VIN.voltage': 0 });
    expect(low['QN.vds']).toBeGreaterThan(3.29);
    expect(Number(low['QN.id'])).toBeLessThan(1e-9);
    const high = dc(inversor, { 'VIN.voltage': 3.3 });
    expect(Number(high['QN.vds'])).toBeLessThan(0.01);
    const mid = dc(inversor, { 'VIN.voltage': 1.65 });
    expect(Number(mid['QN.vds'])).toBeCloseTo(1.65, 1);
    expect(Number(mid['QN.id']) * 1e6).toBeCloseTo(98, -1);
  });
});

describe('35.3 purity', () => {
  it('leaves 5 × 10¹³ stray atoms per cm³ at nine nines', () => {
    expect(impurities(9)).toBeCloseTo(5e13, -10);
    expect(purityText(9)).toBe('99,9999999 %');
    expect(purityText(2)).toBe('99 %');
    expect(verdict(2)).toBe('ruim');
    expect(verdict(6)).toBe('solar');
    expect(verdict(9)).toBe('ok');
    expect(verdict(8)).toBe('solar');
  });
});

describe('35.4 lithography', () => {
  it('resolves the half-pitches the lesson quotes', () => {
    expect(resolution(findSource('arfi'), 0.28)).toBeCloseTo(40, 0);
    expect(resolution(findSource('euv'), 0.4)).toBeCloseTo(16.4, 1);
    expect(resolution(findSource('euv-hna'), 0.4)).toBeCloseTo(9.8, 1);
    expect(resolution(findSource('krf'), 0.4)).toBeCloseTo(124, 0);
    expect(k1For(findSource('arfi'), 20)).toBeCloseTo(0.14, 2);
    expect(exposuresNeeded(0.14)).toBe(3);
    expect(exposuresNeeded(0.35)).toBe(1);
  });

  it('prints lines above k₁ = 0,25 and nothing below', () => {
    for (const s of SOURCES) {
      const limit = (0.25 * s.lambda) / s.na;
      expect(contrast(aerialImage(s, limit * 1.05)), s.id).toBeGreaterThan(0.8);
      expect(contrast(aerialImage(s, limit * 0.95)), s.id).toBeLessThan(0.01);
    }
  });
});

describe('35.5 ion implantation', () => {
  it('follows the range tables', () => {
    expect(range(findIon('boro'), 30).rp).toBeCloseTo(99, 6);
    const as = range(findIon('arsenio'), 50);
    expect(as.rp).toBeGreaterThan(23);
    expect(as.rp).toBeLessThan(58);
    for (const ion of IONS) expect(range(ion, 200).rp).toBeGreaterThan(range(ion, 10).rp);
  });

  it('gives the source/drain example of the lesson', () => {
    const ion = findIon('arsenio');
    expect(peak(ion, 30, 5e15) / 1e21).toBeCloseTo(2.5, 1);
    expect(junctionDepth(ion, 30, 5e15, 1e17)!).toBeCloseTo(60, -1);
    expect(concentration(ion, 30, 5e15, 23)).toBeCloseTo(peak(ion, 30, 5e15), -15);
    expect(junctionDepth(ion, 30, 1e10, 1e17)).toBeNull();
    expect(WAFER_300_AREA).toBeCloseTo(706.9, 1);
    expect(implantTime(5e15, 1e-3)).toBeCloseTo(566, 0);
  });
});

describe('35.6 process flow', () => {
  it('uses seven masks for the inverter', () => {
    expect(masksUntil(STEPS.length - 1)).toHaveLength(7);
    expect(STEPS.at(-1)!.stage3d).toBe(6);
  });
});

describe('35.7 wires', () => {
  it('makes a 1 mm local wire hundreds of times slower than a gate', () => {
    expect(resistivity(20e-9) / 1.7e-8).toBeCloseTo(3, 6);
    expect(wireResistance(findLayer('local'), 1e-3) / 1e3).toBeCloseTo(63.75, 1);
    expect(wireDelay(findLayer('local'), 1e-3) * 1e9).toBeCloseTo(4.85, 1);
    expect(wireDelay(findLayer('global'), 1e-3) * 1e12).toBeCloseTo(0.7, 1);
    // Delay grows with the square of the length.
    const d1 = wireDelay(findLayer('local'), 1e-4);
    expect(wireDelay(findLayer('local'), 2e-4) / d1).toBeCloseTo(4, 6);
    // 50 µA in the local wire: 6,25 MA/cm².
    expect(currentDensity(findLayer('local'), 50e-6) / 1e10).toBeCloseTo(6.25, 2);
  });
});

describe('35.8 scaling', () => {
  it('keeps the power density under Dennard and not after', () => {
    expect(scale(4, 'dennard').powerDensity).toBeCloseTo(1, 6);
    expect(scale(4, 'tensao').powerDensity).toBeCloseTo(16, 6);
    expect(scale(4, 'hoje').powerDensity).toBeCloseTo(4, 6);
    expect(scale(2, 'dennard').density).toBeCloseTo(4, 6);
    expect(moore(2300, 52) / 1e9).toBeCloseTo(154, 0);
  });
});

describe('35.9 yield', () => {
  it('estimates the dies per wafer and the yield of the lesson', () => {
    expect(grossDiesEstimate(300, 100)).toBeCloseTo(640, 0);
    expect(poissonYield(0.1, 100)).toBeCloseTo(0.905, 3);
    expect(poissonYield(0.1, 600)).toBeCloseTo(0.549, 3);
    expect(costPerGoodDie(20000, 579)).toBeCloseTo(34.5, 1);
    const n = placeDies(300, 10).length;
    expect(n).toBeGreaterThan(560);
    expect(n).toBeLessThan(660);
  });

  it('measures close to the Poisson yield on the map', () => {
    const map = waferMap(300, 10, 0.2, 3);
    expect(map.yield).toBeGreaterThan(poissonYield(0.2, 100) - 0.06);
    expect(map.yield).toBeLessThan(poissonYield(0.2, 100) + 0.06);
    expect(waferMap(300, 10, 0).yield).toBe(1);
  });
});

describe('35.10 CMOS networks', () => {
  it('finds NAND and NOR and flags shorts and floating outputs', () => {
    expect(gateName({ up: 'paralelo', down: 'serie' })).toBe('NAND');
    expect(gateName({ up: 'serie', down: 'paralelo' })).toBe('NOR');
    expect(truthTable({ up: 'paralelo', down: 'paralelo' })).toEqual([1, 'curto', 'curto', 0]);
    expect(evaluate({ up: 'serie', down: 'serie' }, 0, 1)).toBe('solta');
  });

  it('matches the NAND circuit', () => {
    const levels: [number, number][] = [
      [0, 0],
      [0, 3.3],
      [3.3, 0],
      [3.3, 3.3],
    ];
    const out = levels.map(([a, b]) => {
      const r = dc(nand, { 'VA.voltage': a, 'VB.voltage': b });
      return Number(r['QPA.vds']) > 1.65 ? 0 : 1;
    });
    expect(out).toEqual(truthTable({ up: 'paralelo', down: 'serie' }));
  });
});
