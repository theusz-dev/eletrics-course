import { describe, expect, it } from 'vitest';
import { bytes, deSize, diferenca, VAZIO } from './medidas';
import { REFERENCIA, VERSOES, versao } from './custo';
import { BYTES_DE_CODIGO, executar } from './trava';
import { dumpRodata, frequencia, seno, tabela } from './seno';
import { CASOS } from './registradores';
import { ESTRATEGIAS, resultado, sabeOMotivo } from './erros';
import { converter, rodarTodos, TAMANHO } from './duble';
import { TRECHOS } from './moderno';
import { chave, INICIAL, maiorCusto, medir, orcamento, veredito, type Escolhas } from './oficina';

describe('48 sizes', () => {
  it('adds text and data for flash, data and bss for RAM', () => {
    expect(deSize(1048, 8, 488)).toEqual({ flash: 1056, ram: 496 });
    expect(VAZIO.flash).toBe(1000);
  });

  it('formats bytes the Brazilian way', () => {
    expect(bytes(1056)).toBe('1.056 bytes');
    expect(bytes(13021)).toBe('12,7 kB');
    expect(bytes(295908)).toBe('289 kB');
    expect(diferenca(-16)).toBe('−16 bytes');
    expect(diferenca(0)).toBe('igual');
  });
});

describe('48.1 what C++ costs', () => {
  it('classes and templates cost nothing over C', () => {
    expect(versao('classe').tamanho).toEqual(REFERENCIA.tamanho);
    expect(versao('template').tamanho).toEqual(REFERENCIA.tamanho);
  });

  it('matches the numbers quoted in the lesson', () => {
    const c = REFERENCIA.tamanho.flash;
    expect(versao('virtual').tamanho.flash - c).toBe(92);
    expect(versao('heap').tamanho.flash - c).toBe(1480);
    expect(versao('excecao').tamanho.flash - c).toBe(11965);
    expect(bytes(versao('iostream').tamanho.flash)).toBe('289 kB');
    expect(new Set(VERSOES.map((v) => v.id)).size).toBe(VERSOES.length);
  });
});

describe('48.2 RAII', () => {
  it('the C version leaves interrupts off on the new early return', () => {
    expect(executar('c', 'invalido').irqLigadas).toBe(false);
    expect(executar('c', 'normal').irqLigadas).toBe(true);
    expect(executar('c', 'cheia').irqLigadas).toBe(true);
  });

  it('the guard turns them on in every path', () => {
    for (const k of ['normal', 'cheia', 'invalido'] as const) {
      const r = executar('raii', k);
      expect(r.irqLigadas).toBe(true);
      expect(r.linhas.at(-1)).toBe(11);
    }
    expect(executar('raii', 'normal').retorno).toBe(true);
    expect(BYTES_DE_CODIGO.raii).toBeLessThanOrEqual(BYTES_DE_CODIGO.c);
  });
});

describe('48.3 constexpr sine table', () => {
  it('the Taylor series is accurate', () => {
    for (let i = 0; i <= 64; i++) {
      const x = (2 * Math.PI * i) / 64;
      expect(Math.abs(seno(x) - Math.sin(x))).toBeLessThan(1e-9);
    }
  });

  it('matches the .rodata of the real build, byte for byte', () => {
    // arm-none-eabi-objdump -s -j .rodata of the lesson program, tabela_seno<64>()
    const real = [
      2048, 2249, 2447, 2642, 2831, 3013, 3185, 3347, 3495, 3630, 3750, 3853, 3939, 4007, 4056,
      4085, 4095, 4085, 4056, 4007, 3939, 3853, 3750, 3630, 3495, 3347, 3185, 3013, 2831, 2642,
      2447, 2249, 2048, 1847, 1649, 1454, 1265, 1083, 911, 749, 601, 466, 346, 243, 157, 89, 40, 11,
      1, 11, 40, 89, 157, 243, 346, 466, 601, 749, 911, 1083, 1265, 1454, 1649, 1847,
    ];
    expect(tabela(64, 12)).toEqual(real);
    expect(dumpRodata(real, 12, 1)[0]).toBe('00 08 c9 08 8f 09 52 0a 0f 0b c5 0b 71 0c 13 0d');
  });

  it('computes 8-bit tables and the output frequency', () => {
    const t = tabela(16, 8);
    expect(t[0]).toBe(128);
    expect(t[4]).toBe(255);
    expect(t[12]).toBe(1);
    expect(frequencia(64_000, 64)).toBe(1000);
  });
});

describe('48.4 typed registers', () => {
  it('every case has a C line, a C++ line and an error', () => {
    for (const c of CASOS) {
      expect(c.c.length).toBeGreaterThan(0);
      expect(c.cpp.length).toBeGreaterThan(0);
      expect(c.erro).toMatch(/^error: /);
    }
    expect(new Set(CASOS.map((c) => c.id)).size).toBe(CASOS.length);
  });
});

describe('48.5 error strategies', () => {
  it('expected costs 32 bytes over a return code and far less than exceptions', () => {
    const f = (k: keyof typeof ESTRATEGIAS) => ESTRATEGIAS[k].tamanho.flash;
    expect(f('expected') - f('codigo')).toBe(32);
    expect(f('excecao') - f('expected')).toBeGreaterThan(10_000);
  });

  it('optional loses the reason, the others keep it', () => {
    expect(sabeOMotivo('optional', 'nack')).toBe(false);
    expect(sabeOMotivo('expected', 'tempo')).toBe(true);
    expect(resultado('codigo', 'fora')).toContain('-3');
    expect(resultado('expected', 'nack')).toContain('Erro::Nack');
  });
});

describe('48.6 static polymorphism and test doubles', () => {
  it('converts the sensor bytes', () => {
    expect(converter(0x19, 0x00, false)).toBe(2500);
    expect(converter(0xf6, 0x00, false)).toBe(-1000);
    expect(converter(0xf6, 0x00, true)).toBe(24600);
  });

  it('the negative-temperature test catches the uint16_t bug', () => {
    expect(rodarTodos(false).every((r) => r.passou)).toBe(true);
    const com = rodarTodos(true);
    expect(com.filter((r) => !r.passou).map((r) => r.nome)).toEqual(['le_temperatura_negativa']);
  });

  it('the template build is smaller than the virtual one', () => {
    expect(TAMANHO.template.flash).toBeLessThan(TAMANHO.virtual.flash);
  });
});

describe('48.7 modern C++', () => {
  it('has four snippets', () => {
    expect(TRECHOS.map((t) => t.id)).toEqual(['span', 'optional', 'variant', 'concepts']);
  });
});

describe('48.8 workshop sizes', () => {
  const melhor: Escolhas = {
    interface: 'template',
    erros: 'expected',
    log: 'snprintf',
    historico: 'array',
  };

  it('starts over budget and ends under the C build', () => {
    expect(veredito(INICIAL)).toBe('acima');
    expect(veredito(melhor)).toBe('dentro');
    expect(orcamento(melhor).flash - medir(melhor).flash).toBe(16);
    expect(veredito({ ...melhor, interface: 'virtual' })).toBe('acima');
    expect(veredito({ ...melhor, log: 'nenhum' })).toBe('dentro');
  });

  it('has a measure for every combination', () => {
    for (const i of ['virtual', 'template'] as const)
      for (const e of ['excecao', 'expected'] as const)
        for (const l of ['nenhum', 'snprintf', 'iostream'] as const)
          for (const h of ['vector', 'array'] as const) {
            const k: Escolhas = { interface: i, erros: e, log: l, historico: h };
            expect(medir(k).flash, chave(k)).toBeGreaterThan(1000);
            expect(maiorCusto(k).length).toBeGreaterThan(0);
          }
  });
});
