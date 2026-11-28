import { describe, expect, it } from 'vitest';
import {
  canConnect,
  evaluate,
  type TerminalId,
  type WireId,
  type Wiring,
} from '../scenarios/troca-central';

/** Connects in the order given. */
const wire = (...pairs: [WireId, TerminalId][]): Wiring =>
  Object.fromEntries(pairs.map(([w, terminal], seq) => [w, { terminal, seq }]));

const RIGHT: [WireId, TerminalId][] = [
  ['terraRede', 'T'],
  ['terraMotor', 'T'],
  ['C', 'COM'],
  ['A', 'ABRE'],
  ['Fm', 'FECHA'],
  ['cap1', 'CAP1'],
  ['cap2', 'CAP2'],
  ['fase', 'F'],
  ['neutro', 'N'],
];

const replace = (from: [WireId, TerminalId][], changes: Partial<Record<WireId, TerminalId>>) =>
  from.map(([w, t]) => [w, changes[w] ?? t] as [WireId, TerminalId]);

describe('troca-central scenario', () => {
  it('the right wiring opens the gate and passes every check', () => {
    const r = evaluate(wire(...RIGHT));
    expect(r.outcome).toBe('abre');
    expect(r.motion).toBe('abrindo');
    expect(r.done).toBe(true);
  });

  it('ABRE and FECHA swapped close the gate; DIP INV fixes it', () => {
    const swapped = wire(...replace(RIGHT, { A: 'FECHA', Fm: 'ABRE' }));
    expect(evaluate(swapped).outcome).toBe('fecha');
    expect(evaluate(swapped, true).outcome).toBe('abre');
    expect(evaluate(wire(...RIGHT), true).outcome).toBe('fecha');
  });

  it('the common swapped with an end makes the motor hum', () => {
    expect(evaluate(wire(...replace(RIGHT, { C: 'ABRE', A: 'COM' }))).outcome).toBe('zumbe');
  });

  it('without the capacitor the motor hums', () => {
    expect(evaluate(wire(...RIGHT.filter(([w]) => w !== 'cap2'))).outcome).toBe('zumbe');
  });

  it('phase on the earth or on COM trips the breaker', () => {
    const toEarth = wire(...RIGHT.filter(([w]) => w !== 'terraRede'), ['fase', 'T']);
    expect(evaluate(toEarth).outcome).toBe('curto-terra');
    const onCom = wire(...RIGHT.filter(([w]) => w !== 'C' && w !== 'fase'), ['fase', 'COM']);
    expect(evaluate(onCom).outcome).toBe('curto');
  });

  it('F and N swapped still open, with a warning and a failed check', () => {
    const r = evaluate(wire(...replace(RIGHT, { fase: 'N', neutro: 'F' })));
    expect(r.outcome).toBe('abre');
    expect(r.text).toContain('fase entrou pelo N');
    expect(r.done).toBe(false);
  });

  it('the motor F wire on the mains F leaves the board off, with a hint', () => {
    const r = evaluate(
      wire(...RIGHT.filter(([w]) => w !== 'Fm' && w !== 'fase'), ['Fm', 'F'], ['fase', 'FECHA']),
    );
    expect(r.outcome).toBe('fase-direta');
    const off = evaluate(wire(...RIGHT.filter(([w]) => w !== 'Fm' && w !== 'fase'), ['Fm', 'F']));
    expect(off.outcome).toBe('sem-energia');
    expect(off.text).toContain('etiqueta F é do motor');
  });

  it('checks the order: earth first, mains last', () => {
    const late = wire(['fase', 'F'], ['neutro', 'N'], ...RIGHT.slice(0, 7));
    const r = evaluate(late);
    expect(r.outcome).toBe('abre');
    expect(r.checks.filter((c) => !c.ok).map((c) => c.text)).toEqual([
      'O primeiro fio ligado foi um terra',
      'A fase e o neutro foram os últimos a ser ligados',
    ]);
  });

  it('the earth terminal takes two wires, the others one', () => {
    const w = wire(['terraRede', 'T']);
    expect(canConnect(w, 'terraMotor', 'T')).toBe(true);
    expect(canConnect(wire(['terraRede', 'T'], ['terraMotor', 'T']), 'fase', 'T')).toBe(false);
    expect(canConnect(wire(['fase', 'F']), 'neutro', 'F')).toBe(false);
  });
});
