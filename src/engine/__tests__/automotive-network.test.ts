import { describe, expect, it } from 'vitest';
import { dominantAt } from '../devices/can-node';
import { netlist, runFor, type NetPart } from './utils';

const num = (frame: { readouts: Record<string, unknown> }, key: string) =>
  frame.readouts[key] as number;

const bus = (terminators: number, extra: NetPart[] = []) =>
  netlist(
    'can',
    [
      {
        id: 'N1',
        type: 'can-node',
        nodes: { canh: 'h', canl: 'l', gnd: '0' },
        params: { sending: true },
      },
      ...Array.from({ length: terminators }, (_, k): NetPart => ({
        id: `RT${k}`,
        type: 'resistor',
        nodes: ['h', 'l'],
        params: { resistance: 120 },
      })),
      { id: 'C1', type: 'capacitor', nodes: ['h', 'l'], params: { capacitance: 1e-9 } },
      ...extra,
    ],
    { kind: 'transient', dt: 5e-8 },
  );

describe('can-node', () => {
  it('reads a 0 of the pattern as dominant, repeating it', () => {
    expect(dominantAt(0, '01', 500000)).toBe(true);
    expect(dominantAt(2.5e-6, '01', 500000)).toBe(false);
    expect(dominantAt(4.5e-6, '01', 500000)).toBe(true);
  });

  it('drives 3,5 V and 1,5 V with two terminators and rests at 2,5 V', () => {
    const dominant = runFor(bus(2), 1.5e-6).frame;
    expect(num(dominant, 'N1.canh')).toBeCloseTo(3.5, 1);
    expect(num(dominant, 'N1.canl')).toBeCloseTo(1.5, 1);
    const recessive = runFor(bus(2), 3.5e-6).frame;
    expect(num(recessive, 'N1.canh')).toBeCloseTo(2.5, 1);
    expect(num(recessive, 'N1.differential')).toBeCloseTo(0, 1);
  });

  it('gets a bigger swing with one terminator and cannot fall with none', () => {
    expect(num(runFor(bus(1), 1.5e-6).frame, 'N1.differential')).toBeCloseTo(2.5, 1);
    expect(num(runFor(bus(0), 3.5e-6).frame, 'N1.differential')).toBeGreaterThan(2);
  });
});

describe('ohmmeter', () => {
  const measure = (parts: NetPart[]) =>
    runFor(netlist('ohm', [{ id: 'M1', type: 'ohmmeter', nodes: ['h', '0'] }, ...parts])).frame;
  const r = (id: string, ohms: number): NetPart => ({
    id,
    type: 'resistor',
    nodes: ['h', '0'],
    params: { resistance: ohms },
  });

  it('reads parallel terminators', () => {
    expect(num(measure([r('R1', 120), r('R2', 120)]), 'M1.resistance')).toBeCloseTo(60, 3);
    expect(num(measure([r('R1', 120)]), 'M1.resistance')).toBeCloseTo(120, 3);
  });

  it('shows OL on an open circuit and refuses a live one', () => {
    expect(measure([]).readouts['M1.overload']).toBe(true);
    const live = measure([{ id: 'V1', type: 'dc-voltage', nodes: ['h', '0'] }]);
    expect(live.readouts['M1.invalid']).toBe(true);
  });
});
