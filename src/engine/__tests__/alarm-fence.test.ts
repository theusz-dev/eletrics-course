import { describe, expect, it } from 'vitest';
import type { CircuitDoc, ParamValue, SimEvent, SimFrame } from '../contract';
import { Simulator } from '../analysis/simulator';
import { loopResistance, zoneStatus } from '../models/alarm-zone';
import cerca from '../../lessons/m21/cerca-pulso.circuit';
import dupla from '../../lessons/m21/zona-dupla.circuit';
import nf from '../../lessons/m21/zona-nf.circuit';

/**
 * The devices of lesson 21.7, `'alarm-panel'` and `'fence-energizer'`, in the
 * lesson circuits: every value the text quotes comes from here.
 */
function run(doc: CircuitDoc, settings: Record<string, ParamValue>, seconds: number) {
  const sim = new Simulator(doc);
  for (const [key, value] of Object.entries(settings)) {
    const [element, param] = key.split('.') as [string, string];
    sim.setParam(element, param, value);
  }
  sim.refresh();
  const events: SimEvent[] = [];
  let peakIp = 0;
  while (sim.t < seconds) {
    sim.step();
    const frame = sim.frame({ samples: false });
    events.push(...frame.events);
    const ip = frame.readouts['RP.current'];
    if (typeof ip === 'number') peakIp = Math.max(peakIp, Math.abs(ip));
  }
  const readouts: SimFrame['readouts'] = sim.frame({ samples: false }).readouts;
  return { readouts, events, peakIp, sim };
}
const n = (r: SimFrame['readouts'], key: string) => r[key] as number;

describe('how a panel reads a zone', () => {
  it('recovers the loop resistance from the voltage', () => {
    expect(loopResistance(2.5, 5, 2200)).toBeCloseTo(2200, 6);
    expect(loopResistance(5, 5, 2200)).toBe(Infinity);
    expect(loopResistance(0, 5, 2200)).toBe(0);
  });

  it('with two resistors, tells the four states apart', () => {
    expect(zoneStatus('deol', 0, 2200)).toBe('curto');
    expect(zoneStatus('deol', 2200, 2200)).toBe('normal');
    expect(zoneStatus('deol', 4400, 2200)).toBe('violada');
    expect(zoneStatus('deol', Infinity, 2200)).toBe('cortada');
  });

  it('with no resistor, a short reads as normal', () => {
    expect(zoneStatus('nf', 0, 2200)).toBe('normal');
    expect(zoneStatus('nf', Infinity, 2200)).toBe('violada');
    expect(zoneStatus('na', 0, 2200)).toBe('violada');
    expect(zoneStatus('eol', 0, 2200)).toBe('curto');
    expect(zoneStatus('eol', Infinity, 2200)).toBe('violada');
  });
});

describe('alarm panel', () => {
  it('NF zone: the door sounds the 12 V siren; a jumper hides it', () => {
    const open = run(nf, { 'S1.closed': false }, 0.5);
    expect(open.readouts['CA.alarm']).toBe(true);
    expect(n(open.readouts, 'SIR.current')).toBeCloseTo(0.29, 2);
    expect(open.events.some((e) => e.element === 'CA')).toBe(true);
    const bridged = run(nf, { 'J1.closed': true, 'S1.closed': false }, 0.5);
    expect(bridged.readouts['CA.status']).toBe('normal');
    expect(bridged.readouts['CA.alarm']).toBe(false);
  });

  it('waits for the response time, and latches until disarmed', () => {
    const quick = run(nf, { 'S1.closed': false }, 0.1);
    expect(quick.readouts['CA.alarm']).toBe(false);
    const { sim } = run(nf, { 'S1.closed': false }, 0.5);
    sim.setParam('S1', 'closed', true);
    sim.step();
    expect(sim.frame().readouts['CA.alarm']).toBe(true);
    sim.setParam('CA', 'armed', false);
    sim.step();
    expect(sim.frame().readouts['CA.alarm']).toBe(false);
  });

  it('two resistors: 2,5 V closed, 3,33 V open, and tampering sounds disarmed', () => {
    expect(n(run(dupla, {}, 0.5).readouts, 'VZ')).toBeCloseTo(2.5, 2);
    expect(n(run(dupla, { 'S1.closed': false }, 0.5).readouts, 'VZ')).toBeCloseTo(3.33, 2);
    const tampering: Record<string, ParamValue>[] = [
      { 'J1.closed': true },
      { 'FIO.closed': false },
    ];
    for (const settings of tampering)
      expect(run(dupla, { 'CA.armed': false, ...settings }, 0.5).readouts['CA.alarm']).toBe(true);
    const quiet = run(dupla, { 'CA.armed': false, 'S1.closed': false }, 0.5);
    expect(quiet.readouts['CA.alarm']).toBe(false);
  });
});

describe('fence energizer', () => {
  const pulse = (settings: Record<string, ParamValue>) => run(cerca, settings, 0.0039);

  it('sends a pulse around a healthy fence and gets about 8,2 kV back', () => {
    const { readouts } = pulse({});
    expect(n(readouts, 'EL.returnPeak')).toBeGreaterThan(8000);
    expect(n(readouts, 'EL.returnPeak')).toBeLessThan(8400);
    expect(readouts['EL.alarm']).toBe(false);
  });

  it('a person takes about 3,4 A for under 0,1 ms and the alarm sounds', () => {
    const { readouts, peakIp } = pulse({ 'SP.closed': true });
    expect(peakIp).toBeGreaterThan(3.2);
    expect(peakIp).toBeLessThan(3.6);
    expect(n(readouts, 'EL.peak')).toBeGreaterThan(1900);
    expect(n(readouts, 'EL.peak')).toBeLessThan(2100);
    expect(n(readouts, 'EL.delivered')).toBeCloseTo(0.11, 2);
    expect(readouts['EL.alarm']).toBe(true);
  });

  it('a damp branch weakens the fence to about 4,3 kV without sounding', () => {
    const { readouts } = pulse({ 'SG.closed': true });
    expect(n(readouts, 'EL.returnPeak') / 1000).toBeCloseTo(4.3, 1);
    expect(readouts['EL.alarm']).toBe(false);
  });

  it('a cut wire brings nothing back', () => {
    const { readouts } = pulse({ 'CORTE.closed': false });
    expect(n(readouts, 'EL.returnPeak')).toBeLessThan(200);
    expect(readouts['EL.alarm']).toBe(true);
  });

  it('with no ground rod there is no way back: no shock and no alarm', () => {
    const { readouts, peakIp } = pulse({ 'HASTE.closed': false, 'SP.closed': true });
    expect(peakIp).toBeLessThan(0.001);
    expect(readouts['EL.alarm']).toBe(false);
  });
});
