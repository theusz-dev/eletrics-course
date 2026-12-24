import { describe, expect, it } from 'vitest';
import type { CircuitDoc, SimFrame } from '../contract';
import { Simulator } from '../analysis/simulator';
import { dischargeResistance } from '../devices/car-battery';
import { netlist, runFor, type NetPart } from './utils';

const r = (frame: SimFrame, key: string) => frame.readouts[key] as number;

describe('car-battery', () => {
  const at = (amps: number, params: Record<string, number> = {}) =>
    runFor(
      netlist('bat', [
        { id: 'B1', type: 'car-battery', nodes: ['p', '0'], params },
        { id: 'I1', type: 'dc-current', nodes: ['0', 'p'], params: { current: amps } },
      ]),
      5,
    ).frame;

  it('delivers its CCA at −18 °C with about 7,2 V', () => {
    expect(r(at(450, { temperature: -18 }), 'B1.voltage')).toBeCloseTo(7.2, 0);
  });

  it('passes the half-CCA load test when healthy and fails it when worn', () => {
    expect(r(at(225, { temperature: 21 }), 'B1.voltage')).toBeGreaterThan(9.6);
    expect(r(at(225, { temperature: 21, health: 0.4 }), 'B1.voltage')).toBeLessThan(9.6);
  });

  it('has more resistance cold, empty and worn', () => {
    const base = dischargeResistance(450, 1, 25);
    expect(dischargeResistance(450, 1, -10)).toBeGreaterThan(base);
    expect(dischargeResistance(450, 0.2, 25)).toBeGreaterThan(base);
    expect(dischargeResistance(200, 1, 25)).toBeGreaterThan(base);
  });

  it('accepts little current when full and much more when low', () => {
    const charging = (soc: number) =>
      r(
        runFor(
          netlist('chg', [
            { id: 'V1', type: 'dc-voltage', nodes: ['p', '0'], params: { voltage: 14.4 } },
            { id: 'B1', type: 'car-battery', nodes: ['p', '0'], params: { soc } },
          ]),
          60,
        ).frame,
        'B1.current',
      );
    expect(-charging(1)).toBeLessThan(2);
    expect(-charging(0.5)).toBeGreaterThan(10);
  });
});

const crank = (bat: Record<string, number> = {}) => {
  const sim = new Simulator(
    netlist(
      'crank',
      [
        { id: 'B1', type: 'car-battery', nodes: ['p', '0'], params: bat },
        { id: 'S1', type: 'switch', nodes: ['p', 'k'], params: { closed: true } },
        { id: 'M1', type: 'starter-motor', nodes: { t30: 'p', t50: 'k', case: '0' } },
      ],
      { kind: 'transient', dt: 5e-4 },
    ),
  );
  sim.refresh();
  return sim;
};

describe('starter-motor', () => {
  it('cranks and fires the engine on a good battery', () => {
    const sim = crank();
    while (sim.t < 2) sim.step();
    const frame = sim.frame();
    expect(frame.readouts['M1.started']).toBe(true);
    expect(frame.readouts['M1.clicks']).toBe(1);
  });

  it('chatters on a flat battery and never fires', () => {
    const sim = crank({ soc: 0.5, health: 0.3 });
    while (sim.t < 2) sim.step();
    const frame = sim.frame();
    expect(r(frame, 'M1.clicks')).toBeGreaterThan(5);
    expect(frame.readouts['M1.started']).toBe(false);
  });
});

const charging = (
  alt: Record<string, number | string>,
  kind: CircuitDoc['analysis']['kind'] = 'dc',
) =>
  netlist(
    'alt',
    [
      { id: 'B1', type: 'car-battery', nodes: ['p', '0'], params: { soc: 0.9 } },
      { id: 'RL', type: 'resistor', nodes: ['p', '0'], params: { resistance: 0.35, watts: 1e6 } },
      { id: 'LP', type: 'lamp', nodes: ['p', 'l'], params: { voltage: 12, power: 2 } },
      { id: 'G1', type: 'alternator', nodes: { bplus: 'p', lamp: 'l', case: '0' }, params: alt },
    ] as NetPart[],
    kind === 'dc' ? { kind: 'dc' } : { kind: 'transient', dt: 2e-5 },
  );

/** Peak-to-peak ripple on B+ after it settles, on the waveform model. */
function ripple(fault: string): number {
  const sim = new Simulator(charging({ engineRpm: 2000, fieldTime: 0.004, fault }, 'transient'));
  sim.refresh();
  while (sim.t < 0.15) sim.step();
  sim.clearSamples();
  while (sim.t < 0.18) sim.step();
  const v = sim.frame().samples!.values.vp!;
  return Math.max(...v) - Math.min(...v);
}

describe('alternator', () => {
  it('holds about 14 V and puts out the lamp once it turns', () => {
    const frame = runFor(charging({ engineRpm: 2500 }), 4).frame;
    expect(r(frame, 'G1.voltage')).toBeGreaterThan(14);
    expect(r(frame, 'G1.voltage')).toBeLessThan(14.4);
    expect(r(frame, 'LP.brightness')).toBeLessThan(0.05);
  });

  it('leaves the lamp on with the engine off', () => {
    const frame = runFor(charging({ engineRpm: 0 }), 4).frame;
    expect(frame.readouts['G1.charging']).toBe(false);
    expect(r(frame, 'LP.brightness')).toBeGreaterThan(0.8);
  });

  it('overcharges with the regulator stuck and stops with no field', () => {
    expect(
      r(runFor(charging({ engineRpm: 2500, fault: 'campo-total' }), 4).frame, 'G1.voltage'),
    ).toBeGreaterThan(15);
    expect(
      r(runFor(charging({ engineRpm: 2500, fault: 'sem-campo' }), 4).frame, 'G1.current'),
    ).toBeCloseTo(0, 3);
  });

  it('shows a much larger ripple with a failed diode', () => {
    const good = ripple('nenhum');
    expect(good).toBeLessThan(0.1);
    expect(ripple('diodo-aberto')).toBeGreaterThan(4 * good);
    expect(ripple('diodo-curto')).toBeGreaterThan(3 * good);
  });
});
