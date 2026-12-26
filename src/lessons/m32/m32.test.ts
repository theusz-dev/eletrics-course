import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import {
  GESTURES,
  TRAINING,
  VARIATION,
  apparentFrequency,
  confusion,
  features,
  findGesture,
  matrixAccuracy,
  take,
  trainClassifier,
  windowSize,
} from './acelerometro';
import { BOARDS, TASKS, findBoard, findTask, fits, inferenceTime } from './chips';
import { IMAGES, KERNELS, convolve, maxPool, multiplications, relu } from './convolucao';
import { SAMPLE_WEIGHTS, TYPICAL, batteryLife, modelBytes, quantize } from './energia';
import filtro from './filtro-antialiasing.circuit';
import neuronio from './neuronio-analogico.circuit';
import { SOLUTION, START, movements, score, sigmoid, weightedSum } from './neuronio';
import { CHECKS, FAULTS, result } from './oficina';
import { BANDS, CLIP_SCORE, FRAMES, spectrogram, tradeoff } from './palavra';
import { TEST, accuracy, createNet, dataset, train } from './treino';
import {
  ALARM,
  ATTENTION,
  anomalyScore,
  bandEnergies,
  rotation,
  spectrum,
  trainDetector,
  verdict,
  type ConditionId,
} from './vibracao';

describe('32.1 does it fit', () => {
  it('gives the times and verdicts the lesson quotes', () => {
    const esp32 = findBoard('esp32');
    const avr = findBoard('avr');
    expect(inferenceTime(esp32, findTask('palavra')) * 1000).toBeCloseTo(104, 0);
    expect(1 - fits(esp32, findTask('palavra')).cpuUse).toBeCloseTo(0.58, 2);
    expect(fits(avr, findTask('palavra')).fit).toBe('flash');
    expect(fits(avr, findTask('anomalia')).fit).toBe('cabe');
    expect(inferenceTime(avr, findTask('anomalia')) * 1000).toBeCloseTo(156, 0);
    for (const t of TASKS.filter((x) => x.id !== 'anomalia'))
      expect(fits(avr, t).fit).not.toBe('cabe');
    for (const b of BOARDS.filter((x) => x.id !== 'avr'))
      expect(fits(b, findTask('pessoa')).fit).toBe('cabe');
    expect(inferenceTime(esp32, findTask('pessoa')) * 1000).toBeCloseTo(243, 0);
    expect(inferenceTime(findBoard('esp32s3'), findTask('pessoa')) * 1000).toBeCloseTo(29, 0);
    expect(inferenceTime(findBoard('esp32s3'), findTask('palavra')) * 1000).toBeCloseTo(12.5, 1);
  });
});

describe('32.2 the neuron', () => {
  const data = movements();
  it('starts with five false alarms and the solution separates everything', () => {
    expect(score(START, data)).toEqual({ correct: 35, total: 40, missed: 0, falseAlarms: 5 });
    expect(score(SOLUTION, data).correct).toBe(40);
    expect(score({ ...SOLUTION, w2: -0.2 }, data).correct).toBeLessThan(40);
  });

  it('matches the worked example', () => {
    expect(sigmoid(weightedSum(SOLUTION, { pico: 3.2, parado: 6 }))).toBeCloseTo(0.66, 2);
    expect(sigmoid(weightedSum(SOLUTION, { pico: 3.0, parado: 0.3 }))).toBeCloseTo(0.33, 2);
  });

  const solve = (x1: number, x2: number, r2 = 20000) => {
    const sim = new Simulator(neuronio);
    sim.setParam('X1', 'voltage', x1);
    sim.setParam('X2', 'voltage', x2);
    sim.setParam('R2', 'resistance', r2);
    sim.refresh();
    return sim.frame();
  };

  it('fires the analog neuron when x1 + 0,5·x2 passes 2,5 V', () => {
    const off = solve(1.5, 1);
    expect(off.readouts.VS).toBeCloseTo(0.5, 1);
    expect(off.readouts['D1.brightness']).toBeLessThan(0.01);
    expect(solve(1.9, 1).readouts['D1.brightness']).toBeLessThan(0.01);
    const on = solve(2.1, 1);
    expect(on.readouts.VS).toBeCloseTo(-0.1, 1);
    expect(on.readouts['D1.current']).toBeGreaterThan(0.006);
    expect(on.readouts['D1.current']).toBeLessThan(0.008);
    // Weight 2 on input 2: 1 V there already counts 2 V.
    expect(solve(0.4, 1, 5000).readouts['D1.brightness']).toBeLessThan(0.01);
    expect(solve(0.6, 1, 5000).readouts['D1.brightness']).toBeGreaterThan(0.1);
  });
});

describe('32.3 training', () => {
  const run = (n: number, hidden: number, rate: number, epochs = 2000) => {
    const data = dataset(n, 11);
    let net = createNet(hidden);
    for (let i = 0; i < epochs / 200; i++) net = train(net, data, rate, 200);
    return { train: accuracy(net, data), test: accuracy(net, TEST) };
  };

  it('learns with a hidden layer and stalls without one', () => {
    const good = run(120, 4, 2);
    expect(good.train).toBeCloseTo(0.92, 1);
    expect(good.test).toBeCloseTo(0.88, 1);
    const line = run(120, 0, 2);
    expect(line.train).toBeCloseTo(0.77, 1);
    expect(line.test).toBeCloseTo(0.72, 1);
  });

  it('overfits with few examples and many neurons', () => {
    const over = run(40, 16, 2);
    expect(over.train).toBe(1);
    expect(over.test).toBeLessThan(0.72);
  });

  it('does not converge with a huge learning rate', () => {
    expect(run(120, 4, 20, 1000).test).toBeLessThan(0.8);
  });
});

describe('32.4 window and aliasing', () => {
  it('counts the numbers of a window', () => {
    expect(windowSize(50, 2)).toEqual({ values: 300, bytes: 600 });
    expect(windowSize(100, 2)).toEqual({ values: 600, bytes: 1200 });
  });

  it('sees the shake at 5 Hz, or a false frequency when sampled slowly', () => {
    const shake = findGesture('sacudir');
    expect(features(take(shake, { fs: 50, window: 2, seed: 4 }), 50)[0]!.freq).toBeCloseTo(5, 0);
    expect(apparentFrequency(5, 8)).toBe(3);
    expect(apparentFrequency(5, 6)).toBe(1);
    expect(features(take(shake, { fs: 6, window: 2, seed: 4 }), 6)[0]!.freq).toBeCloseTo(1, 0);
    expect(apparentFrequency(7, 10)).toBe(3);
  });

  it('reads 1 g on z at rest', () => {
    const f = features(take(findGesture('parado'), { fs: 50, window: 2, seed: 4 }), 50);
    expect(f[2]!.mean).toBeCloseTo(1, 1);
    expect(Math.abs(f[0]!.mean)).toBeLessThan(0.05);
  });
});

describe('32.5 gestures', () => {
  const c = trainClassifier();
  const acc = (o: { fs?: number; variation?: number; rotated?: boolean }) =>
    matrixAccuracy(
      confusion(c, {
        fs: o.fs ?? TRAINING.fs,
        variation: o.variation ?? VARIATION.media,
        rotated: o.rotated,
      }),
    );

  it('gives the accuracies the lesson quotes', () => {
    expect(acc({})).toBe(1);
    expect(acc({ variation: VARIATION.muita })).toBeCloseTo(0.95, 2);
    expect(acc({ fs: 10 })).toBeCloseTo(0.99, 2);
    expect(acc({ fs: 6 })).toBeCloseTo(0.81, 2);
    expect(acc({ rotated: true })).toBe(0.25);
  });

  it('confuses 15 of the 20 shakes at 6 samples per second', () => {
    const m = confusion(c, { fs: 6, variation: VARIATION.media });
    const row = m[GESTURES.findIndex((g) => g.id === 'sacudir')]!;
    expect(row.reduce((a, b) => a + b, 0) - row[1]!).toBe(15);
  });
});

describe('32.6 keyword', () => {
  it('builds a 49 × 40 spectrogram', () => {
    const s = spectrogram('liga');
    expect(s).toHaveLength(FRAMES);
    expect(s[0]).toHaveLength(BANDS);
    expect(FRAMES * BANDS).toBe(1960);
  });

  it('gives the scores and the trade-off the lesson quotes', () => {
    expect(CLIP_SCORE.liga).toBeCloseTo(0.94, 2);
    expect(CLIP_SCORE.desliga).toBeCloseTo(0.23, 2);
    expect(CLIP_SCORE.tv).toBeCloseTo(0.05, 2);
    expect(tradeoff(0.5, 1)).toEqual({ falsePerHour: 70, missed: 0 });
    expect(tradeoff(0.8, 1).falsePerHour).toBe(6);
    expect(tradeoff(0.8, 1).missed).toBeCloseTo(0.085, 3);
    expect(tradeoff(0.85, 1).falsePerHour).toBe(4);
    expect(tradeoff(0.85, 1).missed).toBeCloseTo(0.155, 3);
    expect(tradeoff(0.9, 1).falsePerHour).toBe(0);
    expect(tradeoff(0.9, 1).missed).toBeCloseTo(0.265, 3);
    expect(tradeoff(0.6, 2).falsePerHour).toBe(2);
    expect(tradeoff(0.6, 2).missed).toBeCloseTo(0.105, 3);
  });

  it('filters before the converter as the lesson says', () => {
    const at = (closed: boolean, f0: number) => {
      const sim = new Simulator(filtro);
      sim.setParam('S1', 'closed', closed);
      sim.refresh();
      const { f, magnitude } = sim.frame().sweep!;
      let k = 0;
      f.forEach((v, i) => {
        if (Math.abs(Math.log(v / f0)) < Math.abs(Math.log(f[k]! / f0))) k = i;
      });
      return magnitude.VADC![k]!;
    };
    expect(at(true, 1000)).toBeCloseTo(0.95, 1);
    expect(at(true, 4000)).toBeGreaterThan(0.5);
    expect(at(true, 4000)).toBeLessThan(0.6);
    expect(at(true, 12000)).toBeCloseTo(0.13, 1);
    expect(at(false, 12000)).toBeCloseTo(0.37, 1);
  });
});

describe('32.7 convolution', () => {
  it('counts the multiplications', () => {
    expect(multiplications(12)).toBe(900);
    expect(multiplications(96)).toBe(79524);
  });

  it('finds the window bars with the edge filters', () => {
    const img = IMAGES.janela.pixels;
    const v = relu(convolve(img, KERNELS.vertical.k));
    expect(v).toHaveLength(10);
    expect(Math.max(...v.flat())).toBe(3);
    expect(maxPool(v)).toHaveLength(5);
    const raw = convolve(img, KERNELS.vertical.k).flat();
    expect(Math.min(...raw)).toBeLessThan(0);
  });
});

describe('32.8 memory and battery', () => {
  it('quantizes the sample weights', () => {
    const q = quantize(SAMPLE_WEIGHTS);
    expect(q.scale).toBeCloseTo(0.00898, 5);
    expect(q.q[0]).toBe(91);
    expect(q.q[3]).toBe(-127);
    expect(q.back[0]).toBeCloseTo(0.817, 3);
    expect(q.maxError).toBeLessThan(q.scale / 2 + 1e-12);
    expect(q.maxError).toBeCloseTo(0.004, 3);
  });

  it('sizes the model', () => {
    expect(modelBytes(1_000_000, 32)).toBe(4_000_000);
    expect(modelBytes(250_000, 8)).toBe(250_000);
  });

  it('gives the battery lives the lesson quotes', () => {
    const events = batteryLife(TYPICAL);
    expect(events.average * 1e6).toBeCloseTo(58, 0);
    expect(events.days / 365).toBeCloseTo(3.9, 1);
    const cloud = batteryLife({ ...TYPICAL, wifi: { ...TYPICAL.wifi, perDay: 1440 } });
    expect(cloud.average * 1000).toBeCloseTo(3.05, 2);
    expect(cloud.days).toBeCloseTo(27, 0);
    const pole = batteryLife({ ...TYPICAL, interval: 600, wifi: { ...TYPICAL.wifi, perDay: 1 } });
    expect(pole.average * 1e6).toBeCloseTo(15.8, 1);
  });
});

describe('32.9 anomaly detection', () => {
  const d = trainDetector();
  const s = (condition: ConditionId, severity: number, supplyHz = 60, det = d) =>
    anomalyScore(det, bandEnergies(spectrum({ condition, severity, supplyHz, seed: 9 })));

  it('turns at 1.750 rpm', () => {
    expect(rotation(60) * 60).toBeCloseTo(1750, -1);
  });

  it('gives the distances the lesson quotes', () => {
    expect(s('normal', 0)).toBeCloseTo(0.6, 1);
    expect(verdict(s('desbalanceamento', 0.3))).toBe('normal');
    expect(verdict(s('desbalanceamento', 0.35))).toBe('atencao');
    expect(verdict(s('desbalanceamento', 0.6))).toBe('atencao');
    expect(verdict(s('desbalanceamento', 0.7))).toBe('alarme');
    expect(s('rolamento', 0.1)).toBeCloseTo(2.7, 1);
    expect(s('rolamento', 0.3)).toBeGreaterThan(8);
    expect(s('normal', 0, 45)).toBeCloseTo(4.8, 1);
    const wide = trainDetector([45, 50, 55, 60]);
    expect(s('normal', 0, 45, wide)).toBeCloseTo(0.95, 1);
    expect(verdict(s('rolamento', 0.3, 60, wide))).toBe('alarme');
    for (const c of ['desalinhamento', 'folga'] as const) expect(verdict(s(c, 1))).toBe('alarme');
    expect(ATTENTION).toBe(3);
    expect(ALARM).toBe(6);
  });
});

describe('32.10 workshop', () => {
  it('has results only for checks that exist and a different answer for each fault', () => {
    const ids = new Set(CHECKS.map((c) => c.id));
    for (const f of FAULTS) for (const k of Object.keys(f.results)) expect(ids.has(k)).toBe(true);
    const fingerprints = FAULTS.map((f) => CHECKS.map((c) => result(f, c.id)).join('|'));
    expect(new Set(fingerprints).size).toBe(FAULTS.length);
    expect(FAULTS).toHaveLength(7);
  });
});
