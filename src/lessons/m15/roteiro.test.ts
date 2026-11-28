import { describe, expect, it } from 'vitest';
import { STAGES, summarize, type LogEntry } from './roteiro';

describe('guided case: the board that does not power up (15.4)', () => {
  it('has exactly one right action per stage, among three choices', () => {
    for (const s of STAGES) {
      expect(s.actions).toHaveLength(3);
      expect(s.actions.filter((a) => a.kind === 'certo')).toHaveLength(1);
    }
  });

  it('follows the order of the method: measure, split, test the fuse, look for the short, isolate, fix', () => {
    expect(STAGES.map((s) => s.id)).toEqual([
      'sintoma',
      'onde-para',
      'fusivel',
      'curto',
      'isolar',
      'conserto',
    ]);
  });

  it('never lets a wire in place of the fuse or a bigger fuse pass as a good step', () => {
    const unsafe = STAGES.flatMap((s) => s.actions).filter(
      (a) => /fio no lugar|5 A/.test(a.label) || a.id === 'fio-no-fusivel',
    );
    expect(unsafe.length).toBeGreaterThanOrEqual(2);
    for (const a of unsafe) expect(a.kind).toBe('perigo');
  });

  it('counts the service log', () => {
    const log: LogEntry[] = [
      { stage: 'sintoma', action: 'a', kind: 'desperdicio' },
      { stage: 'sintoma', action: 'b', kind: 'certo' },
      { stage: 'onde-para', action: 'c', kind: 'informa' },
      { stage: 'fusivel', action: 'd', kind: 'perigo' },
    ];
    expect(summarize(log)).toEqual({ steps: 4, informative: 1, wasted: 1, dangerous: 1 });
  });
});
