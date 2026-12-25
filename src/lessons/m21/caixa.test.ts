import { describe, expect, it } from 'vitest';
import { avaliarCaixa, type Ligacao } from './caixa';

const base: Ligacao = { modelo: 'com-neutro', l: 'fase', n: 'neutro', saida: 'retorno' };

describe('smart relay in the wall box (21.4)', () => {
  it.each<[Partial<Ligacao>, string]>([
    [{}, 'funciona'],
    [{ saida: 'neutro' }, 'curto'],
    [{ l: 'neutro', n: 'fase' }, 'perigosa'],
    [{ n: 'retorno' }, 'parada'],
    [{ modelo: 'sem-neutro', n: 'nada' }, 'fantasma'],
    [{ modelo: 'sem-neutro', saida: 'neutro' }, 'curto'],
  ])('%o is %s', (mudanca, esperado) => {
    expect(avaliarCaixa({ ...base, ...mudanca }).situacao).toBe(esperado);
  });
});
