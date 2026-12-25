/** The values lessons 23.2 to 23.9 quote, checked on the circuits themselves. */
import { describe, expect, it } from 'vitest';
import type { CircuitDoc } from '../../engine/contract';
import { renderListening, type Params } from '../../circuit/listen/render';
import { Simulator } from '../../engine/analysis/simulator';
import phone from './amplificador-para-o-celular.circuit';
import speakers from './associacao-de-alto-falantes.circuit';
import opamp from './comparador-e-amplificador.circuit';
import lowpass from './passa-baixa-ativo.circuit';
import wien from './ponte-de-wien.circuit';
import timer from './tom-com-555.circuit';
import hum from './zumbido-no-microfone.circuit';

const hear = (doc: CircuitDoc, params: Params = {}) => renderListening(doc, params);

describe('23.2: op amp', { timeout: 60_000 }, () => {
  it('distorts as a comparator and is clean with the loop closed', () => {
    expect(hear(opamp).distortion).toBeGreaterThan(0.3);
    expect(hear(opamp, { S1: { closed: true } }).distortion).toBeLessThan(0.01);
  });
});

describe('23.4: Sallen-Key against a plain RC', { timeout: 60_000 }, () => {
  it('is about 38 dB down at 10 kHz, the RC about 20 dB', () => {
    const sim = new Simulator(lowpass);
    sim.refresh();
    const sweep = sim.frame({ samples: false }).sweep!;
    const db = (probe: string) => {
      const i = sweep.f.findIndex((f) => f >= 10_000 * 0.999);
      return 20 * Math.log10(sweep.magnitude[probe]![i]!);
    };
    expect(db('VOUT')).toBeCloseTo(-38, -0.5);
    expect(db('VRC')).toBeCloseTo(-20, -0.5);
  });
});

describe('23.5: oscillators', { timeout: 60_000 }, () => {
  it('the Wien bridge plays about 440 Hz and stops with too little gain', () => {
    expect(hear(wien).frequency).toBeCloseTo(440, -1);
    expect(hear(wien, { RF: { resistance: 8000 } }).speakerWatts).toBeLessThan(1e-4);
  });

  it('the 555 plays about 425 Hz with 16 kΩ', () => {
    expect(hear(timer).frequency).toBeCloseTo(425, -1);
  });
});

describe('23.6: hum', { timeout: 60_000 }, () => {
  const quiet = { MIC: { signal: 'silencio' } };

  it('is dominated by the supply ripple and goes away with the three fixes', () => {
    expect(hear(hum, quiet).spl).toBeCloseTo(73, 0);
    const cableOnly = hear(hum, { ...quiet, S2: { closed: false } }).spl;
    expect(cableOnly).toBeGreaterThan(71);
    const clean = hear(hum, {
      ...quiet,
      S1: { closed: true },
      S2: { closed: false },
      S3: { closed: true },
    });
    expect(clean.spl).toBeCloseTo(49, 0);
  });
});

describe('23.8: loudspeakers in series and parallel', { timeout: 60_000 }, () => {
  it('gives 0,56 W with one, 0,28 W in series and 1,13 W in parallel', () => {
    const power = (params: Record<string, boolean>) => {
      const sim = new Simulator(speakers);
      for (const [id, closed] of Object.entries(params)) sim.setParam(id, 'closed', closed);
      sim.refresh();
      while (sim.t < 0.4) sim.step();
      const readouts = sim.frame().readouts;
      return ['LS1', 'LS2', 'LS3'].reduce(
        (sum, id) => sum + Number(readouts[`${id}.averagePower`]),
        0,
      );
    };
    const one = power({});
    expect(one).toBeCloseTo(0.56, 1);
    expect(power({ S1: false }) / one).toBeCloseTo(0.5, 1);
    expect(power({ S2: true }) / one).toBeCloseTo(1.9, 1);
  });
});

describe('23.9: the workshop amplifier', { timeout: 60_000 }, () => {
  const tone = { V1: { signal: 'tom' } };

  it('is clean at 0,3 and clips when the volume goes up', () => {
    const low = hear(phone, tone);
    expect(low.speakerWatts).toBeCloseTo(0.35, 1);
    expect(low.distortion).toBeLessThan(0.01);
    expect(hear(phone, { ...tone, P1: { position: 0.6 } }).distortion).toBeGreaterThan(0.05);
    expect(hear(phone, { ...tone, P1: { position: 1 } }).distortion).toBeGreaterThan(0.2);
  });
});
