import { describe, expect, it } from 'vitest';
import { avaliar, ehNoite, yaml, type Regra } from './regras';

const regra: Regra = { quando: 'presenca', se: ['noite', 'apagada'], entao: 'acender' };

describe('automation rules (21.3)', () => {
  it('counts 18h to 6h as night', () => {
    expect([17, 18, 23, 5, 6].map(ehNoite)).toEqual([false, true, true, true, false]);
  });

  it('runs only with the trigger and every condition', () => {
    const noite = { hora: 20, alguemEmCasa: true, luz: false };
    expect(avaliar(regra, 'presenca', noite).disparou).toBe(true);
    expect(avaliar(regra, 'porta', noite).disparou).toBe(false);
    expect(avaliar(regra, 'presenca', { ...noite, hora: 12 }).explicacao).toContain('é noite');
  });

  it('writes the rule in the current Home Assistant syntax', () => {
    expect(yaml(regra)).toMatch(/^triggers:\n {2}- trigger: state\n/);
    expect(yaml(regra)).toContain('actions:\n  - action: light.turn_on');
    expect(yaml({ ...regra, se: [] })).not.toContain('conditions:');
  });
});
