import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import { LEVELS, nearestLevel, toDbu, toDbv } from './decibel';
import { stage } from './dissipacao';
import doc from './som-e-sinal.circuit';

function spl(amplitude: number): number {
  const sim = new Simulator(doc);
  sim.setParam('V1', 'amplitude', amplitude);
  sim.refresh();
  while (sim.t < 0.3) sim.step();
  return Number(sim.frame().readouts['LS1.spl']);
}

describe('23.1: sound as a signal', () => {
  it('gains 6 dB when the amplitude doubles, as the lesson says', () => {
    expect(spl(2) - spl(1)).toBeCloseTo(6, 0);
    expect(spl(1)).toBeCloseTo(74.6, 0);
  });

  it('names the typical levels', () => {
    const [mic, home, pro, speaker] = LEVELS;
    expect(toDbv(home!.volts)).toBeCloseTo(-10, 6);
    expect(home!.volts).toBeCloseTo(0.316, 3);
    expect(toDbu(pro!.volts)).toBeCloseTo(4, 6);
    expect(pro!.volts).toBeCloseTo(1.228, 3);
    expect(speaker!.volts ** 2 / 8).toBeCloseTo(1, 6);
    expect(nearestLevel(0.004)).toBe(mic);
    expect(nearestLevel(0.4)).toBe(home);
  });
});

describe('23.7: heat in the output stage', () => {
  const base = { vcc: 24, output: 20, heatsink: 3, ambient: 25 } as const;

  it('quotes the worked example: 20 W from ±24 V', () => {
    const ab = stage({ ...base, classe: 'ab' });
    expect(ab.maxOutput).toBeCloseTo(36, 6);
    expect(ab.supply).toBeCloseTo(34.2, 1);
    expect(ab.heat).toBeCloseTo(14.2, 1);
    expect(ab.efficiency).toBeCloseTo(0.585, 2);
    expect(ab.junction).toBeCloseTo(89, 0);
  });

  it('class A burns the most, above all in silence, and class D the least', () => {
    const a = stage({ ...base, classe: 'a', output: 0 });
    expect(a.heat).toBeCloseTo(72, 6);
    expect(a.junction).toBeGreaterThan(150);
    expect(stage({ ...base, classe: 'd' }).heat).toBeCloseTo(2.5, 1);
  });

  it('has the worst class AB heat below full power, at 2·Vcc/π of peak', () => {
    const worst = (2 * 24) / Math.PI;
    const output = worst ** 2 / 16;
    const heat = stage({ ...base, classe: 'ab', output }).heat;
    expect(heat).toBeCloseTo((2 * 24 ** 2) / (Math.PI ** 2 * 8), 6);
    expect(heat).toBeGreaterThan(stage({ ...base, classe: 'ab', output: 36 }).heat);
  });

  it('overheats without a heatsink', () => {
    expect(stage({ ...base, classe: 'ab', heatsink: null }).junction).toBeGreaterThan(150);
  });
});
