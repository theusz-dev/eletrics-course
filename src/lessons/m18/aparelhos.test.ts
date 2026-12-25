import { describe, expect, it } from 'vitest';
import { APPLIANCES, type ApplianceId } from './bancada';
import { checkFault, checkResult, LAVADORA, TV } from './verificacoes';
import {
  LEVEL,
  signals,
  startWasher,
  stepWasher,
  TUB,
  type Phase,
  type Washer,
  type WasherFault,
} from './etapas-lavadora';
import { DOOR_MAX, doorState } from './microondas';
import { decide, JOBS, jobFault } from './orcamentos';

/** Runs a cycle to the end; the phases it went through and the last state. */
function cycle(fault: WasherFault) {
  let m: Washer = startWasher();
  const phases: Phase[] = [m.phase];
  for (let i = 0; i < 2000; i++) {
    const s = signals(m, fault);
    // The interlocks hold in every state.
    if (s.motor === 'centrifuga') expect(s.locked).toBe(true);
    expect(s.valve && s.pump).toBe(false);
    m = stepWasher(m, 0.1, fault);
    if (phases.at(-1) !== m.phase) phases.push(m.phase);
  }
  return { m, phases };
}

describe('washing machine (18.6 and 18.7)', () => {
  it('fills, washes, drains and spins, in 24 minutes', () => {
    const { m, phases } = cycle('nenhum');
    expect(phases).toEqual(['enchendo', 'lavando', 'drenando', 'centrifugando', 'fim']);
    expect(m.t).toBeGreaterThan(23);
    expect(m.t).toBeLessThan(25);
    expect(m.water).toBe(0);
  });

  it.each([
    ['valvula', 'enchendo', 0],
    ['mangueira', 'enchendo', 126],
    ['bomba', 'drenando', LEVEL],
    ['trava', 'centrifugando', 0],
  ] as [WasherFault, Phase, number][])('%s stops at %s', (fault, phase, water) => {
    const { m } = cycle(fault);
    expect(m.phase).toBe('erro');
    expect(m.failed).toBe(phase);
    expect(Math.abs(m.water - water)).toBeLessThan(2.1);
    expect(m.water).toBeLessThan(TUB);
  });

  it('the leaking pump trips the RCD when it is switched on', () => {
    const { m } = cycle('fuga');
    expect(m.tripped).toBe(true);
    expect(m.phase).toBe('drenando');
  });

  it('every fault of the bench is one the machine can have', () => {
    for (const f of LAVADORA.faults) {
      const { m } = cycle(f.id as WasherFault);
      expect(m.tripped || m.phase === 'erro', f.id).toBe(true);
    }
  });
});

describe('microwave door (18.8)', () => {
  it('never heats with the door open more than the interlocks allow', () => {
    for (let mm = 0; mm <= DOOR_MAX; mm++) {
      expect(doorState(mm, 'nenhum', false).heating).toBe(mm < 2);
      expect(doorState(mm, 'primaria', false).heating).toBe(mm < 4);
      expect(doorState(mm, 'primaria', false).short).toBe(false);
      expect(doorState(mm, 'ambas', false).short).toBe(mm >= 6);
      expect(doorState(mm, 'ambas', true).heating).toBe(false);
    }
  });
});

describe('checks (18.7 and 18.9)', () => {
  it.each([LAVADORA, TV])('$id: results name real checks and tell the faults apart', (bench) => {
    const ids = bench.checks.map((c) => c.id);
    for (const f of bench.faults)
      for (const id of Object.keys(f.results)) expect(ids).toContain(id);
    const seen = bench.faults.map((f) => ids.map((c) => checkResult(bench, f, c)).join('|'));
    expect(new Set(seen).size).toBe(bench.faults.length);
    const turns = bench.faults.map((_, i) => checkFault(bench, i).id);
    expect(new Set(turns).size).toBe(bench.faults.length);
  });
});

describe('workshop (18.10)', () => {
  it('has a quote for every fault, and every decision appears', () => {
    const lists = JOBS.map((j) =>
      j.id === 'tv' ? TV.faults : APPLIANCES[j.id as ApplianceId].faults,
    );
    JOBS.forEach((job, i) =>
      expect(Object.keys(job.quotes).sort()).toEqual(lists[i]!.map((f) => f.id).sort()),
    );
    const all = JOBS.flatMap((j) => Object.values(j.quotes).map(decide));
    expect(new Set(all)).toEqual(new Set(['consertar', 'tecnico', 'trocar']));
  });

  it('brings another fault for each appliance in the next round', () => {
    for (let i = 0; i < 3; i++) expect(jobFault(i, 0).id).not.toBe(jobFault(i, 1).id);
  });
});
