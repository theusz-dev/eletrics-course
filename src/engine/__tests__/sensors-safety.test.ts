import { describe, expect, it } from 'vitest';
import type { CircuitDoc } from '../contract';
import { netlist, runFor, type NetPart } from './utils';

/** The devices of lessons 19.6 and 19.7: sensors, PLC input, e-stop and safety relay. */
const bench = (id: string, parts: NetPart[]): CircuitDoc =>
  netlist(
    id,
    [{ id: 'V1', type: 'dc-voltage', nodes: ['p', '0'], params: { voltage: 24 } }, ...parts],
    { kind: 'transient', dt: 0.001 },
  );

describe('three-wire sensor and PLC input', () => {
  const sensor = (output: 'pnp' | 'npn', common: 'p' | '0'): NetPart[] => [
    {
      id: 'S',
      type: 'proximity-sensor',
      nodes: { brown: 'p', blue: '0', black: 'out' },
      params: { output, target: 'metal' },
    },
    { id: 'I', type: 'digital-input', nodes: ['out', common] },
  ];

  it('PNP switches + to the output, NPN switches 0 V', () => {
    expect(runFor(bench('pnp', sensor('pnp', '0')), 0.01).frame.readouts['I.on']).toBe(true);
    expect(runFor(bench('pnp-com24', sensor('pnp', 'p')), 0.01).frame.readouts['I.on']).toBe(false);
    expect(runFor(bench('npn', sensor('npn', 'p')), 0.01).frame.readouts['I.on']).toBe(true);
    expect(runFor(bench('npn-com0', sensor('npn', '0')), 0.01).frame.readouts['I.on']).toBe(false);
  });

  it('draws its own 10 mA at 24 V', () => {
    const doc = bench('consumo', sensor('pnp', '0'));
    const { frame } = runFor(doc, 0.01);
    expect(Math.abs(frame.readouts['V1.current'] as number)).toBeCloseTo(0.01 + 24 / 4700, 4);
  });
});

describe('float switch and terminal strip', () => {
  it('passes the chosen wire on', () => {
    const doc = bench('regua', [
      { id: 'B', type: 'float-switch', nodes: ['p', 'w5'], params: { raised: true } },
      {
        id: 'XT',
        type: 'terminal-patch',
        nodes: {
          s1: 'w1',
          s2: 'w2',
          s3: 'w3',
          s4: 'w4',
          s5: 'w5',
          i0: 'o0',
          i1: 'o1',
          i2: 'o2',
          i3: 'o3',
        },
        params: { i2: '5' },
      },
      { id: 'I0', type: 'digital-input', nodes: ['o0', '0'] },
      { id: 'I2', type: 'digital-input', nodes: ['o2', '0'] },
    ]);
    const { frame } = runFor(doc, 0.01);
    expect(frame.readouts['I2.on']).toBe(true);
    expect(frame.readouts['I0.on']).toBe(false);
  });
});

describe('emergency stop and safety relay', () => {
  const relay = (params: Record<string, string | boolean>): NetPart[] => [
    {
      id: 'S0',
      type: 'emergency-stop',
      nodes: { t11: 's11', t12: 's12', t21: 's21', t22: 's22' },
      params,
    },
    {
      id: 'KS',
      type: 'safety-relay',
      nodes: {
        s11: 's11',
        s12: 's12',
        s21: 's21',
        s22: 's22',
        a1: 'p',
        a2: '0',
        y1: 'y1',
        y2: 'y2',
      },
    },
    { id: 'SR', type: 'push-button', nodes: ['y1', 'y2'] },
  ];

  it('reports each channel, and faults when they disagree for 0,5 s', () => {
    const ok = runFor(bench('canais', relay({})), 0.1).frame.readouts;
    expect(ok['KS.channel1'] && ok['KS.channel2']).toBe(true);
    const pressed = runFor(bench('apertado', relay({ pressed: true })), 1).frame.readouts;
    expect(pressed['KS.channel1'] || pressed['KS.channel2']).toBe(false);
    expect(pressed['KS.fault']).toBe(false);
    const stuck = bench('colado', relay({ pressed: true, defect: 'colado' }));
    expect(runFor(stuck, 0.45).frame.readouts['KS.fault']).toBe(false);
    expect(runFor(stuck, 0.55).frame.readouts['KS.fault']).toBe(true);
  });
});
