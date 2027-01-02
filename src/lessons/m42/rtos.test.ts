import { describe, expect, it } from 'vitest';
import { rmBound, simulate, utilizationOf } from './rtos';
import {
  brokenSystem,
  inversionSystem,
  isrSystem,
  liveSystem,
  LIVE_DEFAULT,
  periodicSystem,
  PERIODIC_DEFAULT,
  queueSystem,
  rtosSystem,
  superloopWorst,
} from './cenarios';

describe('scheduler basics', () => {
  it('the highest priority ready task runs', () => {
    const r = simulate(liveSystem(LIVE_DEFAULT, true));
    expect(r.cpu.slice(0, 2)).toEqual(['a', 'a']);
    expect(r.cpu.slice(2, 7)).toEqual(['b', 'b', 'b', 'b', 'b']);
    expect(r.misses).toEqual([]);
  });
  it('a task that never blocks starves lower priorities', () => {
    const ts = LIVE_DEFAULT.map((t) => ({ ...t }));
    const r = simulate(liveSystem(ts, true, true));
    expect(r.cpu.includes('log')).toBe(true);
    expect(r.cpu.includes('idle')).toBe(false);
  });
});

describe('superloop or rtos', () => {
  it('the superloop makes the button wait a whole turn', () => {
    expect(superloopWorst()).toBe(66);
  });
  it('a high priority button task answers within a tick', () => {
    const r = simulate(rtosSystem(4));
    expect(Math.max(...r.isrLatency.map((x) => x.latency))).toBe(0);
  });
  it('a low priority button task waits behind the others', () => {
    const r = simulate(rtosSystem(1));
    expect(Math.max(...r.isrLatency.map((x) => x.latency))).toBeGreaterThan(10);
  });
});

describe('deadlines', () => {
  it('rate monotonic meets every deadline at 75 %', () => {
    expect(utilizationOf(PERIODIC_DEFAULT)).toBeCloseTo(0.75);
    expect(simulate(periodicSystem(PERIODIC_DEFAULT, true)).misses).toEqual([]);
  });
  it('inverted priorities miss the motor deadline', () => {
    const r = simulate(periodicSystem(PERIODIC_DEFAULT, false));
    expect(r.misses.some((m) => m.task === 'motor')).toBe(true);
  });
  it('the bound for three tasks is about 78 %', () => {
    expect(rmBound(3)).toBeCloseTo(0.7798, 3);
  });
});

describe('queues', () => {
  it('a big enough queue absorbs the sector erase', () => {
    const r = simulate(queueSystem(8, 3, false, 100));
    expect(r.drops.medidas).toBe(0);
  });
  it('a small queue drops measurements during the erase', () => {
    const r = simulate(queueSystem(2, 3, false, 100));
    expect(r.drops.medidas).toBeGreaterThan(0);
  });
});

describe('priority inversion', () => {
  it('without inheritance the high task waits for the medium one', () => {
    const r = simulate(inversionSystem(false));
    expect(r.responses.alta![0]).toBeGreaterThan(12);
  });
  it('with inheritance the high task waits only for the low one to unlock', () => {
    const r = simulate(inversionSystem(true));
    expect(r.responses.alta![0]).toBeLessThanOrEqual(5);
    expect(r.events.some((e) => e.text.includes('herda'))).toBe(true);
  });
});

describe('interrupts', () => {
  it('a high priority handler runs right after the interrupt', () => {
    const r = simulate(isrSystem(3, true));
    expect(Math.max(...r.isrLatency.map((x) => x.latency))).toBe(0);
  });
  it('a low priority handler waits', () => {
    const r = simulate(isrSystem(1, true));
    expect(Math.max(...r.isrLatency.map((x) => x.latency))).toBeGreaterThan(5);
  });
});

describe('broken firmwares', () => {
  it('opposite lock order deadlocks, same order does not', () => {
    expect(simulate(brokenSystem('deadlock', false)).stuck.sort()).toEqual(['config', 'registro']);
    expect(simulate(brokenSystem('deadlock', true)).stuck).toEqual([]);
  });
  it('a polling task starves the watchdog', () => {
    expect(simulate(brokenSystem('fome', false)).responses.watchdog).toEqual([]);
    expect(simulate(brokenSystem('fome', true)).responses.watchdog!.length).toBeGreaterThan(0);
  });
  it('an unprotected read-modify-write loses increments', () => {
    const bad = simulate(brokenSystem('corrida', false));
    expect(bad.vars.contador).toBeLessThan(bad.writes.contador!);
    const good = simulate(brokenSystem('corrida', true));
    expect(good.vars.contador).toBe(good.writes.contador);
  });
});

import { runLogger } from './oficina';
import { STACK_TASKS, heapUse, stackUse } from './pilha';

describe('logger workshop', () => {
  it('the reference board saves every measurement', () => {
    const s = runLogger('nenhum');
    expect(s.measured).toBe(12);
    expect(s.saved).toBe(12);
    expect(s.misses + s.drops).toBe(0);
  });
  it('each broken board shows its symptom', () => {
    expect(runLogger('prioridade').drops).toBeGreaterThan(0);
    expect(runLogger('fila').drops).toBeGreaterThan(0);
    expect(runLogger('heranca').spiWait).toBeGreaterThan(runLogger('nenhum').spiWait);
    expect(runLogger('fome').sent).toBe(0);
    expect(runLogger('ordem').stuck.sort()).toEqual(['com', 'grava']);
  });
});

describe('stacks', () => {
  const o = { printf: false, localBuffer: false, fpu: false };
  it('printf overflows a 128-word sensor stack', () => {
    const t = STACK_TASKS[0]!;
    expect(stackUse(t, 128, o).overflow).toBe(false);
    expect(stackUse(t, 128, { ...o, printf: true }).overflow).toBe(true);
  });
  it('the watermark is what was never used, in words', () => {
    expect(stackUse(STACK_TASKS[2]!, 128, o).watermark).toBe(64);
    expect(heapUse([128, 256])).toBe(1736);
  });
});
