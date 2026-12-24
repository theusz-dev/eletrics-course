import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import doc from './estrela-triangulo.circuit';
import {
  currentSeries,
  speedSeries,
  startTrace,
  type StartTrace,
} from './estrela-triangulo-curvas';

/** The numbers and behaviour the text of lesson 19.4 promises. */
const max = (trace: StartTrace[], from: number, to: number) =>
  Math.max(...trace.filter((s) => s.t >= from && s.t < to).map((s) => s.current));
const at = (trace: StartTrace[], t: number) => trace.find((s) => s.t >= t - 1e-6)!;

describe('19.4 star-delta start', () => {
  it('starts in star on 6,4 A and changes over at 5 s with a 4,2 A peak', () => {
    const t = startTrace(5);
    expect(max(t, 0, 4.9)).toBeCloseTo(6.4, 1);
    expect(at(t, 4.9).rpm).toBeCloseTo(1680, -1);
    expect(at(t, 3).rpm).toBeGreaterThan(1550);
    expect(max(t, 4.9, 8)).toBeCloseTo(4.2, 1);
    expect(at(t, 8).rpm).toBeCloseTo(1764, -1);
    expect(at(t, 8).current).toBeCloseTo(1.9, 1);
  });

  it('gives the peak back when it changes over early, and 19 A direct', () => {
    expect(max(startTrace(2), 1.9, 4)).toBeCloseTo(12.3, 0);
    const direct = startTrace(0);
    expect(max(direct, 0, 8)).toBeCloseTo(19.2, 0);
    expect(at(direct, 1.5).rpm).toBeGreaterThan(1750);
  });

  it('does not move 4 N·m in star, and then takes the whole peak', () => {
    const sim = new Simulator(doc);
    sim.setParam('M1', 'load', 4);
    sim.refresh();
    sim.setParam('B1', 'pressed', true);
    let peak = 0;
    let frame = sim.frame({ samples: false });
    for (let n = 1; n <= 700; n++) {
      if (n === 20) sim.setParam('B1', 'pressed', false);
      sim.step();
      frame = sim.frame({ samples: false });
      if (n === 450) {
        expect(frame.readouts['M1.rpm']).toBe(0);
        expect(frame.readouts['F1.current'] as number).toBeCloseTo(6.4, 1);
      }
      peak = Math.max(peak, frame.readouts['F1.current'] as number);
    }
    expect(peak).toBeCloseTo(19.2, 0);
    expect(frame.readouts['M1.rpm'] as number).toBeGreaterThan(1600);
    expect(frame.readouts['FT1.tripped']).toBe(false);
  });

  it('feeds the two charts of the lesson', () => {
    for (const series of [...currentSeries(), ...speedSeries()]) {
      expect(series.points.length).toBeGreaterThan(100);
      expect(series.points.every(([, v]) => Number.isFinite(v))).toBe(true);
    }
  });
});
