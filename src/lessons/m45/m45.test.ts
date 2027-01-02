import { describe, expect, it } from 'vitest';
import { CARGOS, HABILIDADES, cobertura } from './mercado';
import * as dbg from './depurador';
import { SUITE_INICIAL, TESTES, codigoDoTeste, defeitosPegos, linhaDoUnity, rodar } from './testes';
import { DIFF, PROBLEMAS, avaliar, clicavel } from './revisao';
import { etapas, horasDeGravacao, prazo } from './produto';
import { ITENS, placar } from './portfolio';
import { ORDEM, PERGUNTAS, corrigir } from './entrevista';
import { CRITERIOS, avaliarProjeto } from './rubrica';
import { CASOS } from '../m37/parser';

describe('45.1 skills map', () => {
  it('only uses skills that exist', () => {
    const ids = new Set(HABILIDADES.map((h) => h.id));
    for (const c of CARGOS) for (const h of Object.keys(c.pede)) expect(ids).toContain(h);
  });

  it('counts essential and differential skills', () => {
    const fw = CARGOS.find((c) => c.id === 'firmware')!;
    const zero = cobertura(fw, new Set());
    expect(zero.essenciais).toBe(0);
    expect(zero.faltam.map((h) => h.id)).toContain('depuracao');
    const c = cobertura(fw, new Set(['c', 'registradores', 'rtos']));
    expect(c.essenciais).toBe(2);
    expect(c.diferenciais).toBe(1);
    expect(c.essenciaisTotal).toBe(7);
  });
});

describe('45.2 debugger', () => {
  it('overwrites the pointer with the ASCII bytes of the long name', () => {
    expect(dbg.ponteiroSaida('break-1')).toBe(dbg.END_BUFFER_TX);
    expect(dbg.ponteiroSaida('watch')).toBe(dbg.PONTEIRO_CORROMPIDO);
    const ascii = dbg
      .bytesDoCanal('hardfault')
      .slice(8)
      .map((b) => String.fromCharCode(b))
      .join('');
    expect(ascii).toBe('ERNA');
    expect('TEMP_EXTERNA'.slice(8, 12)).toBe(ascii);
  });

  it('stops where the breakpoints and watchpoints say', () => {
    let e = dbg.ESTADO_INICIAL;
    e = dbg.executar(e, 'continue').estado;
    expect(e.ponto).toBe('hardfault');
    e = dbg.executar(e, 'reset').estado;
    e = dbg.executar(e, 'break').estado;
    e = dbg.executar(e, 'continue').estado;
    expect(e.ponto).toBe('break-1');
    e = dbg.executar(e, 'continue').estado;
    expect(e.ponto).toBe('break-2');
    e = dbg.executar(dbg.executar(e, 'reset').estado, 'watch').estado;
    e = dbg.executar(dbg.executar(e, 'break').estado, 'continue').estado;
    expect(e).toMatchObject({ ponto: 'watch', breakpoint: false, watchpoint: true });
    expect(dbg.executar(e, 'bt').linhas.join('\n')).toContain('canal_renomear');
  });

  it('decodes the fault registers', () => {
    expect(dbg.decodificarCfsr(dbg.CFSR_NA_FALHA).map((b) => b.nome)).toEqual([
      'PRECISERR',
      'BFARVALID',
    ]);
    expect(dbg.regiao(dbg.PONTEIRO_CORROMPIDO)).toMatch(/periféricos/);
    expect(dbg.regiao(dbg.END_BUFFER_TX)).toMatch(/SRAM/);
    expect(dbg.LINHA.hardfault).toBe(14);
    expect(dbg.PROGRAMA.split('\n')[13]).toContain('*canal.saida = b;');
    expect(dbg.PROGRAMA.split('\n')[9]).toContain('strcpy');
    expect(dbg.PROGRAMA.split('\n')[17]).toContain('"SENSOR"');
  });
});

describe('45.3 unit tests', () => {
  it('all pass on the reference parser', () => {
    for (const t of TESTES) expect(rodar(t, 'nenhum'), t.id).toMatchObject({ passou: true });
  });

  it('the happy-path suite catches none of the seven bugs', () => {
    expect(defeitosPegos(SUITE_INICIAL)).toEqual([]);
  });

  it('the full suite catches all seven, each by a dedicated test', () => {
    expect(defeitosPegos(TESTES.map((t) => t.id))).toHaveLength(CASOS.length);
    for (const c of CASOS) {
      const pegos = TESTES.filter((t) => !t.caminhoFeliz && !rodar(t, c.defeito).passou);
      expect(pegos.length, c.defeito).toBeGreaterThanOrEqual(1);
    }
  });

  it('prints Unity-like reports', () => {
    const t = TESTES.find((x) => x.id === 'test_pwm_300_recusado')!;
    expect(linhaDoUnity(t, rodar(t, 'pwm-8-bits'), 40)).toBe(
      "test/test_parser.c:40:test_pwm_300_recusado:FAIL: Expected 'ERRO valor invalido' Was 'OK'",
    );
    const longa = TESTES.find((x) => x.id === 'test_linha_longa_descartada')!;
    expect(rodar(longa, 'linha-longa').obtido).toMatch(/AddressSanitizer/);
    expect(codigoDoTeste(longa)).toContain('LINHA_DE_40_X');
    expect(codigoDoTeste(TESTES.find((x) => x.id === 'test_aceita_crlf')!)).toContain('\\r\\n');
  });
});

describe('45.4 code review', () => {
  it('has every problem on a clickable line', () => {
    for (const p of PROBLEMAS)
      expect(
        DIFF.some((l) => l.problema === p.id && clicavel(l)),
        p.id,
      ).toBe(true);
  });

  it('grades the marked lines', () => {
    const idx = (texto: string) => DIFF.findIndex((l) => l.texto.includes(texto));
    const r = avaliar(new Set([idx('printf("adc'), idx('while (!leitura'), idx('#define')]));
    expect(r.encontrados).toEqual(['printf-na-isr', 'volatile']);
    expect(r.falsos).toBe(1);
  });
});

describe('45.5 prototype to product', () => {
  const base = {
    preTesteEmc: true,
    radio: 'modulo' as const,
    gravacao: 'jiga' as const,
    lote: 10000,
  };

  it('programming time grows with the run', () => {
    expect(horasDeGravacao({ ...base, gravacao: 'manual' })).toBe(500);
    expect(horasDeGravacao(base)).toBeCloseTo(55.6, 1);
  });

  it('adds or skips stages', () => {
    expect(etapas({ ...base, radio: 'nenhum' }).some((e) => e.id === 'anatel')).toBe(false);
    expect(etapas({ ...base, preTesteEmc: false }).some((e) => e.id === 'pre-emc')).toBe(false);
    const p = prazo(base);
    expect(p.semanas).toBe(4 + 8 + 2 + 6 + 4 + 4 + 6 + 4 + 2);
    expect(p.seReprovar).toBe(p.semanas + 3);
    const sem = prazo({ ...base, preTesteEmc: false });
    expect(sem.seReprovar).toBeGreaterThan(p.seReprovar);
  });
});

describe('45.6 portfolio', () => {
  it('is ready with the top group and three engineer items', () => {
    const topo = ITENS.filter((i) => i.grupo === 'primeiros-30-segundos').map((i) => i.id);
    expect(placar(new Set(topo)).pronto).toBe(false);
    expect(placar(new Set([...topo, 'esquema', 'testes', 'commits'])).pronto).toBe(true);
    expect(placar(new Set(['esquema'])).faltaNoTopo.length).toBe(topo.length);
  });
});

describe('45.7 interview', () => {
  it('has a shuffle for each question, with the right option somewhere', () => {
    expect(ORDEM).toHaveLength(PERGUNTAS.length);
    for (const o of ORDEM) expect([...o].sort()).toEqual([0, 1, 2]);
  });

  it('grades and lists themes to review', () => {
    const c = corrigir({ 0: 0, 1: 2, 6: 1 });
    expect(c).toEqual({ acertos: 1, respondidas: 3, revisar: ['C', 'RTOS'] });
  });
});

describe('45.8 rubric', () => {
  it('needs level 2 in every mandatory criterion', () => {
    const todos2 = Object.fromEntries(CRITERIOS.map((c) => [c.id, 2]));
    expect(avaliarProjeto(todos2).pronto).toBe(true);
    const r = avaliarProjeto({ ...todos2, ota: 1, hardware: 0 });
    expect(r.faltam.map((c) => c.id)).toEqual(['ota']);
    expect(r.maximo).toBe(24);
    expect(avaliarProjeto({ funciona: 9 }).pontos).toBe(3);
  });
});
