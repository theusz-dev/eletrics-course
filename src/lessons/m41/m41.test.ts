import { describe, expect, it } from 'vitest';
import { CHANGES, summary } from './mudanca';
import { CALLS, LEVEL, PIECES, score } from './camadas';
import { CAFE, dispatch, leavesOf, start } from './hsm';
import { BUTTON_LIMIT_MS, runLoop } from './eventos';
import { run } from './interfaces';
import { cost } from './portabilidade';
import { bench } from './campo';
import { QUESTIONS, totalMinutesWithout } from './documentacao';
import { apply, available, initial, verdict, type Step } from './refatoracao';

describe('change requests', () => {
  it('the layered firmware touches fewer places for every change', () => {
    for (const c of CHANGES) {
      expect(summary('camadas', c).places).toBeLessThan(summary('espaguete', c).places);
      expect(c.impact.camadas.testable).toBe(true);
      expect(c.impact.espaguete.testable).toBe(false);
    }
  });
});

describe('layers', () => {
  it('a perfect answer scores every piece', () => {
    const all = Object.fromEntries(PIECES.map((p) => [p.id, p.layer]));
    expect(score(all)).toBe(PIECES.length);
    expect(score({})).toBe(0);
  });
  it('the hal is the lowest layer and calls going up are flagged', () => {
    expect(LEVEL.hal).toBeLessThan(LEVEL.drivers);
    expect(CALLS.find((c) => c.id === 'c3')!.ok).toBe(false);
  });
});

describe('coffee machine', () => {
  const ctx = { copo: true };
  it('starts off and drills into heating when turned on', () => {
    let s = start(CAFE).leaf;
    expect(s).toBe('desligada');
    const r = dispatch(CAFE, s, 'LIGAR', ctx);
    s = r.leaf;
    expect(s).toBe('aquecendo');
    expect(r.log).toEqual([
      'entra em Ligada: acende o LED de ligada',
      'entra em Aquecendo: liga a resistência',
    ]);
  });
  it('the guard blocks coffee without a cup', () => {
    let s = dispatch(CAFE, 'desligada', 'LIGAR', ctx).leaf;
    s = dispatch(CAFE, s, 'TEMPERATURA_OK', ctx).leaf;
    const r = dispatch(CAFE, s, 'BOTAO_CAFE', { copo: false });
    expect(r.leaf).toBe('pronta');
    expect(r.ignored).toBe(true);
  });
  it('running out of water while grinding exits grinder and preparing, not on', () => {
    const r = dispatch(CAFE, 'moendo', 'SEM_AGUA', ctx);
    expect(r.leaf).toBe('erro');
    expect(r.handledBy).toBe('ligada');
    expect(r.log).toEqual([
      'sai de Moendo: desliga o moedor',
      'sai de Preparando: destrava a porta',
      'entra em Sem água: acende o LED vermelho',
    ]);
  });
  it('one DESLIGAR in the parent covers every leaf inside it', () => {
    expect(leavesOf(CAFE, 'ligada').sort()).toEqual(
      ['aquecendo', 'erro', 'extraindo', 'moendo', 'pronta'].sort(),
    );
    for (const leaf of leavesOf(CAFE, 'ligada'))
      expect(dispatch(CAFE, leaf, 'DESLIGAR', ctx).leaf).toBe('desligada');
  });
  it('an unhandled event is ignored', () => {
    expect(dispatch(CAFE, 'desligada', 'BOTAO_CAFE', ctx).ignored).toBe(true);
  });
});

describe('event loop', () => {
  it('a fast display keeps every button under the limit', () => {
    const r = runLoop(false);
    expect(r.worstButtonLatency).toBeLessThanOrEqual(BUTTON_LIMIT_MS);
  });
  it('a slow display makes a button wait behind it', () => {
    const r = runLoop(true);
    expect(r.worstButtonLatency).toBeGreaterThan(BUTTON_LIMIT_MS);
    expect(r.maxQueue).toBeGreaterThan(runLoop(false).maxQueue);
  });
});

describe('sensor interface', () => {
  it('the simulated ramp turns the heater off at the end', () => {
    const t = run('simulado');
    expect(t[0]!.heater).toBe(true);
    expect(t[5]!.heater).toBe(false);
  });
  it('three failures in a row go to the safe state', () => {
    const t = run('falhando');
    expect(t[1]!.heater).toBe(true);
    expect(t[2]!.heater).toBe(false);
  });
});

describe('portability', () => {
  it('a board file keeps the cost of a new board at one file', () => {
    expect(cost('bsp', 3).filesForNewBoard).toBe(1);
    expect(cost('ifdef', 3).ifdefs).toBe(28);
    expect(cost('copia', 3).fixCopies).toBe(3);
  });
});

describe('field diagnosis', () => {
  const all = { logIn: 'flash', resetCause: true, faultRecord: true, flushOnFault: true } as const;
  it('with everything saved, every incident is diagnosed', () => {
    for (const i of ['watchdog', 'hardfault', 'energia'] as const)
      expect(bench(i, all).diagnosed).toBe(true);
  });
  it('a plain RAM log is gone after a watchdog reset', () => {
    const v = bench('watchdog', { ...all, logIn: 'ram' });
    expect(v.diagnosed).toBe(false);
    expect(v.lines).toHaveLength(1);
  });
  it('a .noinit log survives a reset but not a power cut', () => {
    expect(bench('watchdog', { ...all, logIn: 'noinit' }).diagnosed).toBe(true);
    expect(bench('energia', { ...all, logIn: 'noinit' }).diagnosed).toBe(false);
  });
  it('a hard fault needs the fault record', () => {
    expect(bench('hardfault', { ...all, faultRecord: false }).diagnosed).toBe(false);
  });
});

describe('documentation', () => {
  it('each question has a different kind of answer', () => {
    expect(new Set(QUESTIONS.map((q) => q.answer)).size).toBe(QUESTIONS.length);
    expect(totalMinutesWithout()).toBe(1095);
  });
});

describe('refactoring', () => {
  const order: Step[] = [
    'testes',
    'hal-gpio',
    'driver-sensor',
    'interface-sensor',
    'maquina-de-estados',
    'config-placa',
  ];
  it('tests first catch the rounding change', () => {
    const s = order.reduce(apply, initial());
    expect(verdict(s)).toBe('sucesso');
    expect(s.caught).toBe(true);
    expect(s.metrics.mainLines).toBe(870);
    expect(s.metrics.globals).toBe(18);
  });
  it('tests last let the regression ship', () => {
    const s = [...order.slice(1), 'testes' as Step].reduce(apply, initial());
    expect(verdict(s)).toBe('regressao');
  });
  it('the interface needs the driver first', () => {
    expect(available(initial(), 'interface-sensor')).toBe(false);
  });
});
