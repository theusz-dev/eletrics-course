import { describe, expect, it } from 'vitest';
import { CASA_NORMAL, testar, type Funcao } from './casa';

const funciona = (mudanca: Partial<typeof CASA_NORMAL>, f: Funcao) =>
  testar({ ...CASA_NORMAL, ...mudanca }, f).ok;

describe('house failures (21.1)', () => {
  it('keeps the local functions without internet', () => {
    for (const f of ['interruptor', 'app-local', 'presenca', 'sirene'] as const)
      expect(funciona({ internet: false }, f)).toBe(true);
    for (const f of ['app-nuvem', 'voz', 'aviso'] as const)
      expect(funciona({ internet: false }, f)).toBe(false);
  });

  it('sends the alarm notice during a blackout only with a backup', () => {
    expect(funciona({ energia: false }, 'aviso')).toBe(false);
    expect(funciona({ energia: false, nobreak: true }, 'aviso')).toBe(true);
    expect(funciona({ energia: false }, 'sirene')).toBe(true);
  });

  it('loses the automation, not the wall switch, when the hub stops', () => {
    expect(funciona({ central: false }, 'presenca')).toBe(false);
    expect(funciona({ central: false }, 'interruptor')).toBe(true);
  });
});
