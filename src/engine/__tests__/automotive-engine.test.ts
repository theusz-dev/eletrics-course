import { describe, expect, it } from 'vitest';
import type { CircuitDoc, ParamValue, SimFrame } from '../contract';
import { Simulator } from '../analysis/simulator';
import { pedalAt } from '../devices/throttle-sensor';
import { mapFraction } from '../devices/map-sensor';
import { netlist, runFor, type NetPart } from './utils';

const num = (frame: SimFrame, key: string) => frame.readouts[key] as number;

/** Runs for `seconds` and collects the range of the given readouts or node probes. */
function range(doc: CircuitDoc, seconds: number, keys: string[]) {
  const sim = new Simulator(doc);
  sim.refresh();
  const min: Record<string, number> = {};
  const max: Record<string, number> = {};
  while (sim.t < seconds) {
    sim.step();
    const frame = sim.frame();
    for (const k of keys) {
      const v = num(frame, k);
      min[k] = Math.min(min[k] ?? v, v);
      max[k] = Math.max(max[k] ?? v, v);
    }
  }
  return { min, max, frame: sim.frame() };
}

const tran = (dt: number): CircuitDoc['analysis'] => ({ kind: 'transient', dt });

describe('crank-sensor', () => {
  const inductive = (rpm: number, fault = 'nenhum') =>
    range(
      netlist(
        'crank',
        [
          {
            id: 'CR',
            type: 'crank-sensor',
            nodes: { sig: 's', gnd: '0' },
            params: { rpm, fault },
          },
          { id: 'R1', type: 'resistor', nodes: ['s', '0'], params: { resistance: 1e5 } },
        ],
        tran(2e-5),
      ),
      0.08,
      ['R1.voltage'],
    );

  it('makes an alternating voltage that grows with speed', () => {
    const slow = inductive(850);
    expect(slow.max['R1.voltage']).toBeCloseTo(3.4, 1);
    expect(slow.min['R1.voltage']).toBeCloseTo(-3.4, 1);
    expect(inductive(3000).max['R1.voltage']).toBeCloseTo(12, 0);
  });

  it('loses amplitude with a large air gap and all signal with a broken wire', () => {
    expect(inductive(850, 'entreferro').max['R1.voltage']).toBeLessThan(1);
    expect(inductive(850, 'aberto').max['R1.voltage']).toBeLessThan(0.01);
  });

  it('as a Hall sensor switches the pulled-up signal between 5 V and near zero', () => {
    const doc = netlist(
      'hall',
      [
        { id: 'V1', type: 'dc-voltage', nodes: ['p', '0'], params: { voltage: 5 } },
        { id: 'R1', type: 'resistor', nodes: ['p', 's'], params: { resistance: 1000 } },
        {
          id: 'HS',
          type: 'crank-sensor',
          nodes: { vcc: 'p', sig: 's', gnd: '0' },
          params: { kind: 'hall' },
        },
      ],
      tran(2e-5),
    );
    const { min, max } = range(doc, 0.02, ['R1.voltage']);
    expect(min['R1.voltage']).toBeLessThan(0.01);
    expect(max['R1.voltage']).toBeGreaterThan(4.8);
  });
});

describe('throttle-sensor and map-sensor', () => {
  const read = (type: string, params: Record<string, ParamValue>) =>
    num(
      runFor(
        netlist('sensor', [
          { id: 'V1', type: 'dc-voltage', nodes: ['p', '0'], params: { voltage: 5 } },
          { id: 'X1', type, nodes: { vcc: 'p', sig: 's', gnd: '0' }, params },
          { id: 'R1', type: 'resistor', nodes: ['s', '0'], params: { resistance: 1e5 } },
        ]),
      ).frame,
      'R1.voltage',
    );

  it('goes from 0,5 V closed to 4,5 V open and drops on a worn track', () => {
    expect(read('throttle-sensor', { position: 0 })).toBeCloseTo(0.5, 1);
    expect(read('throttle-sensor', { position: 1 })).toBeCloseTo(4.5, 1);
    expect(read('throttle-sensor', { position: 0.3, fault: 'trilha-gasta' })).toBeLessThan(0.05);
    expect(read('throttle-sensor', { position: 0.6, fault: 'trilha-gasta' })).toBeGreaterThan(2);
  });

  it('presses and releases the pedal by itself', () => {
    expect(pedalAt(0)).toBe(0);
    expect(pedalAt(2)).toBeCloseTo(1, 5);
    expect(pedalAt(3.5)).toBeCloseTo(0, 5);
  });

  it('gives a voltage proportional to the manifold pressure', () => {
    expect(read('map-sensor', { pressure: 35 })).toBeCloseTo(5 * mapFraction(35), 1);
    expect(read('map-sensor', { pressure: 35, fault: 'mangueira' })).toBeCloseTo(4.4, 1);
    expect(read('map-sensor', { fault: 'aberto' })).toBeLessThan(0.05);
  });
});

describe('lambda-sensor', () => {
  const doc = (params: Record<string, ParamValue>) =>
    netlist(
      'lambda',
      [
        { id: 'V1', type: 'dc-voltage', nodes: ['r', '0'], params: { voltage: 0.45 } },
        { id: 'R1', type: 'resistor', nodes: ['r', 's'], params: { resistance: 1e6 } },
        { id: 'O2', type: 'lambda-sensor', nodes: ['s', '0'], params },
      ],
      tran(2e-3),
    );

  it('swings in closed loop, and less when aged', () => {
    const good = range(doc({}), 3, ['O2.voltage']);
    expect(good.min['O2.voltage']).toBeLessThan(0.15);
    expect(good.max['O2.voltage']).toBeGreaterThan(0.8);
    const lazy = range(doc({ fault: 'preguicosa' }), 3, ['O2.voltage']);
    expect(lazy.min['O2.voltage']).toBeGreaterThan(0.3);
    expect(lazy.max['O2.voltage']).toBeLessThan(0.65);
  });

  it('shows the bias voltage when cold or dead', () => {
    const silent: Record<string, ParamValue>[] = [{ hot: false }, { fault: 'morta' }];
    for (const params of silent)
      expect(num(runFor(doc(params), 0.1).frame, 'O2.voltage')).toBeCloseTo(0.45, 2);
  });
});

const driver = (rpm: number, pulse: number, clamp: number, nodes: [string, string]): NetPart => ({
  id: 'ECU',
  type: 'ecu-driver',
  nodes: { out: nodes[0], gnd: nodes[1] },
  params: { rpm, pulse, clamp },
});

describe('ignition-coil', () => {
  const run = (params: Record<string, ParamValue> = {}, pulse = 3) =>
    range(
      netlist(
        'ign',
        [
          { id: 'V1', type: 'dc-voltage', nodes: ['p', '0'], params: { voltage: 14 } },
          {
            id: 'B1',
            type: 'ignition-coil',
            nodes: { t15: 'p', t1: 'k', t4: 'h', case: '0' },
            params,
          },
          driver(1500, pulse, 380, ['k', '0']),
        ],
        tran(1e-5),
      ),
      0.02,
      ['B1.secondaryVoltage', 'ECU.voltage', 'B1.current'],
    );

  it('charges, kicks and fires the plug', () => {
    const r = run();
    expect(num(r.frame, 'B1.peakCurrent')).toBeCloseTo(6.8, 0);
    expect(r.max['ECU.voltage']).toBeGreaterThan(370);
    expect(r.max['B1.secondaryVoltage']).toBeCloseTo(12000, -2);
    expect(num(r.frame, 'B1.sparks')).toBe(1);
    expect(num(r.frame, 'B1.sparkTime')).toBeGreaterThan(1.5);
    expect(num(r.frame, 'B1.energy')).toBeCloseTo(0.115, 2);
  });

  it('needs more voltage for a worn plug', () => {
    expect(run({ fault: 'vela-gasta' }).max['B1.secondaryVoltage']).toBeGreaterThan(21000);
  });

  it('misfires with a fouled plug, shorted turns or too little charging time', () => {
    for (const r of [
      run({ fault: 'vela-suja' }),
      run({ fault: 'espiras-em-curto' }),
      run({}, 0.6),
    ]) {
      expect(num(r.frame, 'B1.sparks')).toBe(0);
      expect(num(r.frame, 'B1.misfires')).toBe(1);
    }
  });
});

describe('fuel-injector and ecu-driver', () => {
  const run = (pulse: number, params: Record<string, ParamValue> = {}) =>
    range(
      netlist(
        'inj',
        [
          { id: 'V1', type: 'dc-voltage', nodes: ['p', '0'], params: { voltage: 14 } },
          { id: 'INJ', type: 'fuel-injector', nodes: ['p', 'k'], params },
          driver(850, pulse, 60, ['k', '0']),
        ],
        tran(1e-5),
      ),
      0.03,
      ['INJ.current', 'ECU.voltage'],
    );

  it('opens for a little less than the pulse and clamps the kick', () => {
    const r = run(3);
    expect(r.max['INJ.current']).toBeCloseTo(0.94, 1);
    expect(r.max['ECU.voltage']).toBeCloseTo(61, 0);
    expect(num(r.frame, 'INJ.openTime')).toBeCloseTo(2.2, 1);
    expect(num(r.frame, 'INJ.volume')).toBeCloseTo(6.6, 1);
  });

  it('delivers in proportion to the pulse, less when clogged, nothing when stuck', () => {
    expect(num(run(10).frame, 'INJ.openTime')).toBeCloseTo(9.2, 1);
    expect(num(run(3, { fault: 'entupido' }).frame, 'INJ.volume')).toBeCloseTo(4, 1);
    expect(num(run(3, { fault: 'travado' }).frame, 'INJ.volume')).toBe(0);
    expect(run(3, { fault: 'aberto' }).max['INJ.current']).toBeLessThan(0.001);
  });
});
