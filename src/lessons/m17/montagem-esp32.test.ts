import { describe, expect, it } from 'vitest';
import { ANSWER, STEPS, test } from './montagem-esp32';

describe('DIY smart lamp wiring (17.7)', () => {
  it('each wire has exactly one right end', () => {
    for (const s of STEPS) expect(s.choices.filter((c) => c.outcome === 'ok')).toHaveLength(1);
  });

  it('the answer works', () => expect(test(ANSWER)).toBe('ok'));

  it('is undefined until every wire is placed', () => {
    expect(test({ fase: 'com' })).toBeUndefined();
  });

  it('reports the worst outcome', () => {
    expect(test({ ...ANSWER, na: 'neutro', cinco: '3v3' })).toBe('curto');
    expect(test({ ...ANSWER, cinco: '3v3', fase: 'rosca' })).toBe('queima');
    expect(test({ ...ANSWER, fonte: 'saida' })).toBe('nao-funciona');
    expect(test({ ...ANSWER, gnd: 'neutro' })).toBe('choque');
  });
});
