import { describe, expect, it } from 'vitest';
import type { CircuitDoc } from '../contract';
import { Simulator } from '../analysis/simulator';
import { CLIPS, clipSamples } from '../models/audio-clips';
import { pressureFromCurrent, speakerImpedance, speakerSpec, splOf } from '../models/loudspeaker';
import { netlist, runFor } from './utils';

const driven = (
  source: Record<string, number | string>,
  speaker: Record<string, number> = {},
  analysis: CircuitDoc['analysis'] = { kind: 'transient', dt: 2e-5 },
) =>
  netlist(
    'falante',
    [
      { id: 'V1', type: 'audio-source', nodes: ['s', '0'], params: { rout: 0.001, ...source } },
      { id: 'LS1', type: 'loudspeaker', nodes: ['s', '0'], params: speaker },
    ],
    analysis,
  );

const rms = (v: ArrayLike<number>) => {
  let sum = 0;
  for (let k = 0; k < v.length; k++) sum += v[k]! ** 2;
  return Math.sqrt(sum / v.length);
};

/** Current of the loudspeaker over the last `seconds`, after `settle`. */
function currents(doc: CircuitDoc, settle: number, seconds: number): number[] {
  const sim = new Simulator({
    ...doc,
    probes: [{ id: 'I', kind: 'current', element: 'LS1' }],
  });
  sim.refresh();
  while (sim.t < settle) sim.step();
  sim.clearSamples();
  const out: number[] = [];
  while (sim.t < settle + seconds) {
    sim.step();
    if (sim.steps % 1000 === 0) out.push(...sim.frame().samples!.values.I!);
  }
  return [...out, ...sim.frame().samples!.values.I!];
}

describe('loudspeaker', () => {
  it('has its nominal impedance in the mids, a peak at the resonance and a rise in the treble', () => {
    const s = speakerSpec(8, 90);
    const z = (f: number) => Math.hypot(...speakerImpedance(s, 2 * Math.PI * f));
    expect(z(400)).toBeGreaterThan(6.8);
    expect(z(400)).toBeLessThan(9);
    expect(z(90)).toBeGreaterThan(30);
    expect(z(10000)).toBeGreaterThan(15);
  });

  it.each([60, 90, 400, 3000])('draws in time the current of its impedance at %i Hz', (f) => {
    const i = currents(driven({ amplitude: 2, frequency: f }), 0.3, 12 / f);
    const z = Math.hypot(...speakerImpedance(speakerSpec(8, 90), 2 * Math.PI * f));
    expect(rms(i)).toBeCloseTo(Math.SQRT2 / z, 2);
    expect(rms(i) / (Math.SQRT2 / z)).toBeCloseTo(1, 1);
  });

  it('matches the AC sweep', () => {
    const sim = new Simulator(
      driven({}, {}, { kind: 'ac-sweep', source: 'V1', fStart: 90, fStop: 900, points: 2 }),
    );
    sim.refresh();
    expect(sim.frame().sweep!.magnitude.vs![0]).toBeCloseTo(1, 3);
  });

  it('gives about 86 dB at 1 m with 1 W, in the device and in the render', () => {
    const doc = driven({ amplitude: 4, frequency: 500 });
    const i = currents(doc, 0.3, 0.1);
    const p = pressureFromCurrent(i, 2e-5, speakerSpec(8, 90)).subarray(2500);
    const { frame } = runFor(doc, 0.5);
    expect(frame.readouts['LS1.averagePower']).toBeCloseTo(1, 0);
    expect(splOf(rms(p))).toBeGreaterThan(84);
    expect(splOf(rms(p))).toBeLessThan(88);
    expect(Math.abs(Number(frame.readouts['LS1.spl']) - splOf(rms(p)))).toBeLessThan(0.5);
  });

  it('holds the cone away from rest with DC, and burns far above its rating', () => {
    const dc = netlist('cc', [
      { id: 'B1', type: 'battery', nodes: ['s', '0'], params: { voltage: 1.5 } },
      { id: 'LS1', type: 'loudspeaker', nodes: ['s', '0'] },
    ]);
    const { frame } = runFor(dc, 0.1);
    expect(frame.readouts['LS1.current']).toBeCloseTo(1.5 / 6.8, 1);
    expect(Number(frame.readouts['LS1.position'])).toBeGreaterThan(5e-4);

    const hot = netlist('cc', [
      { id: 'B1', type: 'battery', nodes: ['s', '0'], params: { voltage: 12 } },
      { id: 'LS1', type: 'loudspeaker', nodes: ['s', '0'], params: { power: 1 } },
    ]);
    const burned = runFor(hot, 5).frame;
    expect(burned.readouts['LS1.burned']).toBe(true);
    expect(burned.events.some((e) => e.kind === 'damaged')).toBe(true);
    expect(Math.abs(Number(burned.readouts['LS1.current']))).toBeLessThan(1e-6);
  });
});

describe('audio source', () => {
  it('drops through its output resistance', () => {
    const doc = netlist(
      'saida',
      [
        {
          id: 'V1',
          type: 'audio-source',
          nodes: ['s', '0'],
          params: { amplitude: 1, frequency: 1000, rout: 100 },
        },
        { id: 'R1', type: 'resistor', nodes: ['s', '0'], params: { resistance: 100 } },
      ],
      { kind: 'transient', dt: 1e-5 },
    );
    expect(runFor(doc, 0.00025).frame.readouts.vs).toBeCloseTo(0.5, 3);
  });

  it.each(CLIPS)('plays the clip "%s" at its amplitude and loops without a click', (id) => {
    const clip = clipSamples(id);
    let peak = 0;
    for (const v of clip) peak = Math.max(peak, Math.abs(v));
    expect(peak).toBeCloseTo(1, 5);
    expect(rms(clip)).toBeGreaterThan(0.04);
    expect(Math.abs(clip[0]!)).toBeLessThan(0.02);
    expect(Math.abs(clip[clip.length - 1]!)).toBeLessThan(0.02);
  });
});
