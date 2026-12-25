import { describe, expect, it } from 'vitest';
import { PROJETO_INICIAL, TESTES, type Projeto } from './oficina';

const completo: Projeto = {
  centralLocal: true,
  interruptores: true,
  nobreak: true,
  saidaMecanica: true,
  brokerProtegido: true,
};

describe('the complete house (21.9)', () => {
  it('fails every test as it starts', () => {
    expect(TESTES.filter((t) => t.passa(PROJETO_INICIAL))).toEqual([]);
  });

  it('passes every test with all the choices', () => {
    expect(TESTES.every((t) => t.passa(completo))).toBe(true);
  });

  it('needs the backup to warn during a blackout', () => {
    const t = TESTES.find((x) => x.id === 'sem-energia')!;
    expect(t.passa({ ...completo, nobreak: false })).toBe(false);
  });
});
