import { describe, expect, it } from 'vitest';
import { Simulator } from '../analysis/simulator';
import { netlist } from './utils';

const volts = (sim: Simulator, id: string) => Number(sim.frame().readouts[`${id}.voltage`]);

describe('electret-mic', () => {
  it('draws its bias current through the resistor in silence', () => {
    const sim = new Simulator(
      netlist('mic', [
        { id: 'V1', type: 'dc-voltage', nodes: ['vcc', '0'], params: { voltage: 9 } },
        { id: 'R1', type: 'resistor', nodes: ['vcc', 's'], params: { resistance: 4700 } },
        { id: 'M1', type: 'electret-mic', nodes: ['s', '0'], params: { signal: 'silencio' } },
      ]),
    );
    sim.refresh();
    expect(volts(sim, 'R1')).toBeCloseTo(0.25e-3 * 4700, 3);
  });
});

describe('power-amp', () => {
  const amp = (input: number) => {
    const sim = new Simulator(
      netlist(
        'amp',
        [
          { id: 'V1', type: 'dc-voltage', nodes: ['i', '0'], params: { voltage: input } },
          {
            id: 'A1',
            type: 'power-amp',
            nodes: { in: 'i', out: 'o', gnd: '0' },
            params: { gain: 20, vcc: 9, rout: 0.01 },
          },
          { id: 'R1', type: 'resistor', nodes: ['o', '0'], params: { resistance: 8 } },
        ],
        { kind: 'transient', dt: 1e-4 },
      ),
    );
    while (sim.t < 0.001) sim.step();
    return volts(sim, 'R1');
  };

  it('multiplies a small signal by its gain', () => {
    expect(amp(0.05)).toBeCloseTo(1, 2);
    expect(amp(-0.05)).toBeCloseTo(-1, 2);
  });

  it('never goes past half the supply', () => {
    expect(amp(2)).toBeCloseTo(3.7, 1);
    expect(amp(-2)).toBeCloseTo(-3.7, 1);
  });
});
