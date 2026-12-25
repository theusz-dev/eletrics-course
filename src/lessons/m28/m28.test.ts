import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import amp from './amplificador-do-receptor.circuit';
import {
  budget,
  mismatchLossDb,
  swr,
  attenuationPer100m,
  CABLES,
  channelFrequency,
} from './coaxial';
import { channelBitRate, constellation, errorRate, receive, symbolErrorRate } from './constelacao';
import { earthBulge, fresnelRadius, fspl, link, radioHorizon } from './enlace';
import { audioAntenna, channelCount, findService, quarterWave } from './faixas';
import { CHECKS, FAULTS, result } from './oficina';
import radio from './radio-de-galena.circuit';
import sintonia from './circuito-sintonizado.circuit';
import {
  amSidebandShare,
  amTotalPower,
  besselJ,
  carson,
  envelopeDistortion,
  fmAdvantageDb,
  fmSpectrum,
  rejectionDb,
  resonance,
  tuningCapacitance,
} from './sinais';
import { imageOf, localOscillator, reception } from './superhet';

const cable = (id: string) => CABLES.find((c) => c.id === id)!;

describe('28.1 bands', () => {
  it('gives the antenna and channel numbers the lesson quotes', () => {
    expect(audioAntenna() / 1000).toBeCloseTo(75, 0);
    expect(channelCount(findService('fm'))).toBe(100);
    expect(channelCount(findService('om'))).toBe(117);
    expect(channelCount(findService('tv'))).toBe(38);
    expect(quarterWave(findService('om'))).toBeCloseTo(67, 0);
    expect(quarterWave(findService('fm'))).toBeCloseTo(0.76, 2);
    expect(quarterWave(findService('5g')) * 100).toBeCloseTo(2.1, 1);
  });
});

describe('28.2 AM', () => {
  it('puts 11 % of the power in the sidebands at m = 0,5 and 33 % at m = 1', () => {
    expect(amSidebandShare(0.5)).toBeCloseTo(0.111, 3);
    expect(amSidebandShare(1)).toBeCloseTo(1 / 3, 3);
    expect(amTotalPower(10, 0.67)).toBeCloseTo(12.2, 1);
  });

  it('detects without distortion up to m = 1 and clips above', () => {
    expect(envelopeDistortion(0.5)).toBeLessThan(0.01);
    expect(envelopeDistortion(1)).toBeLessThan(0.01);
    expect(envelopeDistortion(1.3)).toBeGreaterThan(0.05);
  });
});

describe('28.3 FM', () => {
  it('follows the Bessel table and Carson rule', () => {
    expect(besselJ(0, 2.405)).toBeCloseTo(0, 3);
    expect(besselJ(1, 1)).toBeCloseTo(0.4401, 4);
    expect(carson(75e3, 15e3)).toBe(180e3);
    expect(fmAdvantageDb(5)).toBeCloseTo(26.5, 1);
    // The lines carry all the power.
    const total = fmSpectrum(75e3, 15e3, 0, 0).reduce((s, [, a]) => s + a * a, 0);
    expect(total).toBeCloseTo(1, 3);
  });
});

describe('28.4 tuned circuit', () => {
  it('tunes the dial with 240 µH', () => {
    expect(resonance(240e-6, 106e-12) / 1e3).toBeCloseTo(1000, -1);
    expect(tuningCapacitance(240e-6, 530e3) * 1e12).toBeCloseTo(376, 0);
    expect(tuningCapacitance(240e-6, 1700e3) * 1e12).toBeCloseTo(36.5, 0);
    expect(tuningCapacitance(240e-6, 640e3) * 1e12).toBeCloseTo(258, 0);
  });

  it('peaks where the lesson says, with Q set by the antenna coupling', () => {
    const q: Record<number, number> = {};
    for (const r of [5000, 20000, 100000]) {
      const sim = new Simulator(sintonia);
      sim.setParam('RA', 'resistance', r);
      sim.refresh();
      const { f, magnitude } = sim.frame().sweep!;
      const mag = magnitude.VT!;
      let k = 0;
      mag.forEach((v, i) => {
        if (v > mag[k]!) k = i;
      });
      expect(f[k]! / 1e3).toBeGreaterThan(970);
      expect(f[k]! / 1e3).toBeLessThan(1030);
      const half = mag[k]! / Math.SQRT2;
      let lo = f[0]!;
      let hi = f[f.length - 1]!;
      for (let i = k; i >= 0; i--)
        if (mag[i]! < half) {
          lo = f[i]!;
          break;
        }
      for (let i = k; i < mag.length; i++)
        if (mag[i]! < half) {
          hi = f[i]!;
          break;
        }
      q[r] = f[k]! / (hi - lo);
    }
    expect(q[5000]).toBeGreaterThan(2.5);
    expect(q[5000]).toBeLessThan(4);
    expect(q[20000]).toBeGreaterThan(9);
    expect(q[20000]).toBeLessThan(14);
    expect(q[100000]).toBeGreaterThan(30);
    expect(q[100000]).toBeLessThan(50);
  });
});

/** Peaks of the tank and of the earphone between 2 ms and 8 ms. */
function listen(c: number, filter = true) {
  const sim = new Simulator(radio);
  sim.setParam('CV', 'capacitance', c);
  sim.setParam('S1', 'closed', filter);
  sim.refresh();
  let tank = 0;
  let audio = -Infinity;
  while (sim.t < 0.008 - 1e-9) {
    for (let i = 0; i < 5000; i++) sim.step();
    const frame = sim.frame({ samples: true });
    if (sim.t <= 0.002) continue;
    for (const v of frame.samples!.values.VT!) tank = Math.max(tank, Math.abs(v));
    for (const v of frame.samples!.values.VA!) audio = Math.max(audio, v);
  }
  return { tank, audio };
}

describe('28.5 crystal radio', () => {
  it('picks one station at a time with the values the lesson quotes', () => {
    const between = listen(180e-12);
    expect(between.tank).toBeLessThan(0.5);
    expect(between.audio).toBeLessThan(0.2);
    const b = listen(106e-12);
    expect(b.tank).toBeGreaterThan(0.85);
    expect(b.tank).toBeLessThan(0.95);
    expect(b.audio).toBeGreaterThan(0.45);
    expect(b.audio).toBeLessThan(0.56);
  }, 60_000);
});

describe('28.6 superheterodyne', () => {
  it('tunes, and lets the image in without a preselector', () => {
    expect(localOscillator(1000e3)).toBe(1455e3);
    expect(imageOf(700e3)).toBe(1610e3);
    expect(reception(890e3, 0)).toMatchObject({ kind: 'limpo', main: { station: { id: 'e890' } } });
    expect(reception(700e3, 0)).toMatchObject({
      kind: 'imagem',
      main: { station: { id: 'e1610' } },
    });
    expect(reception(700e3, 30).kind).toBe('interferencia');
    expect(reception(700e3, 100)).toMatchObject({
      kind: 'limpo',
      main: { station: { id: 'e700' } },
    });
    expect(rejectionDb(1610e3, 700e3, 100)).toBeCloseTo(45.4, 1);
  });
});

describe('28.7 coax and TV antenna', () => {
  it('has the mismatch and cable losses the lesson quotes', () => {
    expect(swr(75, 50)).toBeCloseTo(1.5, 3);
    expect(mismatchLossDb(75, 50)).toBeLessThan(0.2);
    expect(attenuationPer100m(cable('rg6'), 600e6)).toBeCloseTo(17, 0);
    expect(attenuationPer100m(cable('rg59'), 600e6)).toBeCloseTo(27, 0);
    expect(attenuationPer100m(cable('rg58'), 600e6)).toBeCloseTo(43, 0);
    expect(channelFrequency(40)).toBe(629e6);
  });

  it('follows the explore task step by step', () => {
    const base = {
      place: 'medio',
      antenna: 'interna',
      cable: 'rg6',
      length: 15,
      channel: 28,
      splitter: 1,
      badConnectors: false,
      amplifier: false,
    } as const;
    expect(budget(base)).toMatchObject({ status: 'instavel' });
    expect(budget(base).level).toBeCloseTo(44.9, 1);
    const yagi = budget({ ...base, antenna: 'yagi' });
    expect(yagi.level).toBeCloseTo(61, 0);
    const four = budget({ ...base, antenna: 'yagi', splitter: 4, length: 40 });
    expect(four.level).toBeCloseTo(49, 0);
    expect(
      budget({ ...base, antenna: 'yagi', splitter: 4, length: 40, amplifier: true }).status,
    ).toBe('bom');
    expect(
      budget({ ...base, place: 'perto', antenna: 'yagi', splitter: 4, length: 40, amplifier: true })
        .status,
    ).toBe('saturado');
  });

  it('solves the farm example', () => {
    const farm = {
      place: 'longe',
      antenna: 'yagi-grande',
      cable: 'rg6',
      length: 30,
      channel: 40,
      splitter: 2,
      badConnectors: false,
      amplifier: false,
    } as const;
    expect(budget(farm).level).toBeCloseTo(45.6, 1);
    expect(budget({ ...farm, amplifier: true }).level).toBeCloseTo(65.6, 1);
    expect(budget({ ...farm, cable: 'rg59' }).level).toBeLessThan(45);
  });
});

describe('28.8 propagation', () => {
  it('computes horizon, path loss and Fresnel zone', () => {
    expect(radioHorizon(1.5, 1.5)).toBeCloseTo(10.1, 1);
    expect(radioHorizon(100, 10)).toBeCloseTo(54.2, 1);
    expect(radioHorizon(16, 4)).toBeCloseTo(24.7, 1);
    expect(fspl(1, 2400)).toBeCloseTo(100, 0);
    expect(fspl(10, 915)).toBeCloseTo(111.7, 1);
    expect(fresnelRadius(2, 2437)).toBeCloseTo(7.8, 1);
    expect(fresnelRadius(10, 915)).toBeCloseTo(28.6, 1);
    expect(earthBulge(12)).toBeCloseTo(2.1, 1);
  });

  it('follows the explore task', () => {
    const ht = { radio: 'ht', h1: 1.5, h2: 1.5, obstacle: 'casas' } as const;
    expect(link({ ...ht, dKm: 3 }).margin).toBeCloseTo(24, 0);
    expect(link({ ...ht, dKm: 8 }).margin).toBeCloseTo(15, 0);
    expect(link({ ...ht, dKm: 12 }).beyondHorizon).toBe(true);
    const high = link({ ...ht, dKm: 12, h2: 30 });
    expect(high.horizon).toBeCloseTo(27.6, 1);
    expect(high.ok).toBe(true);
    expect(high.margin).toBeCloseTo(12, 0);
    for (const h of [1.5, 10, 60])
      expect(link({ radio: 'wifi', dKm: 2, h1: h, h2: h, obstacle: 'livre' }).ok).toBe(false);
    const lora = link({ radio: 'lora', dKm: 10, h1: 10, h2: 1.5, obstacle: 'arvores' });
    expect(lora.received).toBeCloseTo(-105.7, 1);
    expect(lora.margin).toBeCloseTo(24, 0);
  });
});

describe('28.9 constellations', () => {
  it('keeps unit average energy', () => {
    for (const id of ['bpsk', 'qpsk', '16qam', '64qam'] as const) {
      const pts = constellation(id);
      const e = pts.reduce((s, [i, q]) => s + i * i + q * q, 0) / pts.length;
      expect(e).toBeCloseTo(1, 9);
    }
  });

  it('matches the error rates the lesson quotes', () => {
    expect(symbolErrorRate('qpsk', 14)).toBeLessThan(1e-6);
    expect(symbolErrorRate('qpsk', 6)).toBeCloseTo(0.045, 2);
    expect(symbolErrorRate('64qam', 14)).toBeCloseTo(0.42, 1);
    expect(symbolErrorRate('64qam', 27)).toBeLessThan(1e-5);
    expect(symbolErrorRate('64qam', 26)).toBeGreaterThan(1e-5);
    expect(symbolErrorRate('16qam', 21)).toBeLessThan(1e-5);
    // The scattered points agree with the theory.
    expect(errorRate(receive('64qam', 14, 4000, 3))).toBeCloseTo(0.42, 1);
    expect(channelBitRate(6) / 1e6).toBeCloseTo(18, 6);
    expect(channelBitRate(2) / 1e6).toBeCloseTo(6, 6);
  });
});

describe('28.10 workshop', () => {
  it('has a distinct result for each fault and a normal for each check', () => {
    for (const f of FAULTS) {
      const differs = CHECKS.filter((c) => result(f, c.id) !== c.normal);
      expect(differs.length, f.id).toBeGreaterThan(0);
      for (const id of Object.keys(f.results))
        expect(
          CHECKS.some((c) => c.id === id),
          id,
        ).toBe(true);
    }
    const signatures = FAULTS.map((f) => CHECKS.map((c) => result(f, c.id)).join('|'));
    expect(new Set(signatures).size).toBe(FAULTS.length);
  });

  it('amplifies the detector tone about 11 times, as the lesson says', () => {
    const run = (fault: string, battery: number) => {
      const sim = new Simulator(amp);
      sim.setParam('C1', 'fault', fault);
      sim.setParam('BAT', 'voltage', battery);
      sim.refresh();
      const span: Record<string, [number, number]> = {};
      while (sim.t < 0.2) {
        for (let i = 0; i < 1000; i++) sim.step();
        const frame = sim.frame({ samples: true });
        if (sim.t <= 0.1) continue;
        for (const k of ['VB', 'VC', 'VO']) {
          const s = span[k] ?? [Infinity, -Infinity];
          for (const v of frame.samples!.values[k]!) {
            s[0] = Math.min(s[0], v);
            s[1] = Math.max(s[1], v);
          }
          span[k] = s;
        }
      }
      return span;
    };
    const good = run('none', 9);
    expect(good.VO![1]).toBeGreaterThan(1);
    expect(good.VO![1]).toBeLessThan(1.2);
    expect((good.VC![0] + good.VC![1]) / 2).toBeCloseTo(5, 0);
    const open = run('open', 9);
    expect(open.VB![1] - open.VB![0]).toBeLessThan(0.01);
    expect(open.VB![0]).toBeCloseTo(1.5, 1);
    const weak = run('none', 5);
    expect((weak.VC![0] + weak.VC![1]) / 2).toBeCloseTo(4, 0);
  }, 60_000);
});
