import { describe, expect, it } from 'vitest';
import { acidente, BARREIRAS, EVENTOS } from './acidente';
import { asil, PERIGOS, SIL_PFH } from './risco';
import { CODIGO, conferir, LINHAS_CERTAS, VIOLACOES } from './misra';
import { cobertura, comDefeito, esperado, linha, PRESETS } from './cobertura';
import { conferirMatriz, MATRIZ } from './rastreabilidade';
import {
  DISCREPANCIA,
  LIMITADOR,
  PERIGO,
  simular,
  T_FALHA,
  type ConfigAquecedor,
} from './aquecedor';
import { arvore, avaliar, FMEA, npr, umEm } from './fmea';
import { campanha, FALHAS, NENHUM, TODOS } from './falhas';

describe('53.1 barriers', () => {
  it('needs every barrier to fail', () => {
    expect(acidente(new Set()).acontece).toBe(true);
    const r = acidente(new Set(['interface']));
    expect(r.acontece).toBe(false);
    expect(r.paradoEm?.id).toBe('interface');
    for (const e of EVENTOS) expect(BARREIRAS.some((b) => b.id === e.barreira)).toBe(true);
  });
});

describe('53.2 ASIL', () => {
  it('follows the ISO 26262 table', () => {
    expect(asil(3, 4, 3)).toBe('D');
    expect(asil(3, 4, 2)).toBe('C');
    expect(asil(2, 4, 3)).toBe('C');
    expect(asil(3, 2, 3)).toBe('B');
    expect(asil(1, 3, 3)).toBe('A');
    expect(asil(1, 4, 1)).toBe('QM');
    expect(asil(0, 4, 3)).toBe('QM');
    expect(asil(3, 4, 0)).toBe('QM');
  });

  it('classifies the five functions of the lesson', () => {
    expect(PERIGOS.map((p) => asil(p.s, p.e, p.c))).toEqual(['D', 'D', 'B', 'A', 'QM']);
    expect(SIL_PFH[2]).toEqual({ sil: 3, de: 1e-8, ate: 1e-7 });
  });
});

describe('53.3 MISRA', () => {
  it('points at lines that exist and are not marked as clean', () => {
    const lines = CODIGO.split('\n');
    for (const v of VIOLACOES) expect(lines[v.linha - 1]!.trim().length).toBeGreaterThan(0);
    expect(lines[VIOLACOES[0]!.linha - 1]).toContain('#define');
    expect(lines[11]).toContain('malloc');
    for (const l of Object.keys(LINHAS_CERTAS))
      expect(VIOLACOES.some((v) => v.linha === Number(l))).toBe(false);
  });

  it('counts hits, misses and false alarms', () => {
    const r = conferir(new Set([4, 10, 6]));
    expect(r.achadas).toHaveLength(2);
    expect(r.faltando).toHaveLength(4);
    expect(r.alarmesFalsos).toEqual([6]);
  });
});

describe('53.4 coverage', () => {
  it('reads the truth table', () => {
    expect(linha(6)).toEqual([true, true, false]);
    expect(esperado(linha(2))).toBe(true);
    expect(comDefeito(linha(2))).toBe(false);
  });

  it('gives 100 % of lines with one test and misses the bug', () => {
    const c = cobertura([4]);
    expect(c.instrucoes).toBe(2);
    expect(c.decisoes).toBe(1);
    expect(c.revelam).toEqual([]);
  });

  it('needs four tests for MC/DC, and they catch the missing !', () => {
    const p = (id: string) => PRESETS.find((x) => x.id === id)!.testes;
    expect(cobertura(p('decisao')).decisoes).toBe(2);
    expect(cobertura(p('decisao')).revelam).toEqual([]);
    const cond = cobertura(p('condicoes'));
    expect(cond.condicoes).toBe(6);
    expect(cond.mcdc).toBe(0);
    const m = cobertura(p('mcdc'));
    expect(m.mcdc).toBe(3);
    expect(m.revelam.length).toBeGreaterThan(0);
    expect(cobertura([0, 1, 2, 3, 4, 5, 6, 7]).mcdc).toBe(3);
  });
});

describe('53.5 traceability', () => {
  it('has one right answer per row', () => {
    const certo = Object.fromEntries(MATRIZ.map((l) => [l.id, l.certo]));
    expect(conferirMatriz(certo)).toBe(MATRIZ.length);
    expect(conferirMatriz({})).toBe(0);
    expect(new Set(MATRIZ.map((l) => l.certo)).size).toBe(5);
  });
});

describe('53.6 heater', () => {
  const cfg = (c: Partial<ConfigAquecedor>): ConfigAquecedor => ({
    arquitetura: 'um',
    falha: 'nenhuma',
    faixa: false,
    limitador: false,
    ...c,
  });

  it('holds 60 °C without faults', () => {
    const r = simular(cfg({}));
    expect(r.desfecho).toBe('normal');
    const fim = r.serie.filter((p) => p.t > 60);
    for (const p of fim) expect(Math.abs(p.T - 60)).toBeLessThan(2.5);
  });

  it('overheats with one sensor that came off', () => {
    const r = simular(cfg({ falha: 'solto', faixa: true }));
    expect(r.desfecho).toBe('superaquecido');
    expect(r.tPerigo! - T_FALHA).toBeLessThan(30);
    expect(r.Tmax).toBeGreaterThan(PERIGO);
  });

  it('catches the open wire with the range check alone', () => {
    expect(simular(cfg({ falha: 'aberto' })).desfecho).toBe('superaquecido');
    const r = simular(cfg({ falha: 'aberto', faixa: true }));
    expect(r.desfecho).toBe('seguro');
    expect(r.tDeteccao).toBe(T_FALHA);
  });

  it('stops without warning with a shorted sensor and no range check', () => {
    expect(simular(cfg({ falha: 'curto' })).desfecho).toBe('parado-sem-aviso');
  });

  it('reaches the safe state with two channels', () => {
    for (const falha of ['solto', 'deriva', 'aberto'] as const) {
      const r = simular(cfg({ arquitetura: 'dois', falha }));
      expect(r.desfecho).toBe('seguro');
      expect(r.Tmax).toBeLessThan(PERIGO);
    }
    const d = simular(cfg({ arquitetura: 'dois', falha: 'deriva' }));
    expect(d.tDeteccao! - T_FALHA).toBeGreaterThanOrEqual(DISCREPANCIA / 0.5);
    expect(d.tDeteccao! - T_FALHA).toBeLessThan(15);
  });

  it('keeps working with three channels', () => {
    const r = simular(cfg({ arquitetura: 'tres', falha: 'solto' }));
    expect(r.desfecho).toBe('degradado');
    expect(r.Tmax).toBeLessThan(65);
  });

  it('is saved only by the thermal cutoff', () => {
    const r = simular(cfg({ falha: 'solto', limitador: true }));
    expect(r.desfecho).toBe('limitador');
    expect(r.Tmax).toBeLessThan(LIMITADOR + 2);
  });
});

describe('53.7 FMEA and fault tree', () => {
  it('computes and ranks the RPN', () => {
    expect(npr(10, 3, 9)).toBe(270);
    const antes = avaliar({});
    expect(antes[0]!.modo.id).toBe('rele-colado');
    const depois = avaliar({ 'rele-colado': 'monitor' });
    const rele = depois.find((l) => l.modo.id === 'rele-colado')!;
    expect(rele.npr).toBe(90);
    expect(rele.s).toBe(10);
    expect(FMEA).toHaveLength(6);
  });

  it('shows the common cause', () => {
    expect(umEm(arvore({ limitador: false, mesmoRele: false }).topo)).toBe('1 em 590');
    expect(umEm(arvore({ limitador: true, mesmoRele: false }).topo)).toBe('1 em 590.000');
    expect(umEm(arvore({ limitador: true, mesmoRele: true }).topo)).toBe('1 em 5.000');
  });
});

describe('53.8 fault injection', () => {
  it('ends every fault in the safe state with all mechanisms', () => {
    expect(campanha(TODOS).every((r) => r.resultado.fim === 'seguro')).toBe(true);
    expect(campanha(NENHUM).every((r) => r.resultado.fim === 'perigo')).toBe(true);
    expect(FALHAS).toHaveLength(8);
  });

  it('needs the second relay for a stuck relay', () => {
    const rele = (m: typeof TODOS) =>
      campanha(m).find((r) => r.falha.id === 'rele-colado')!.resultado.fim;
    expect(rele({ ...NENHUM, monitorRele: true })).toBe('perigo');
    expect(rele({ ...NENHUM, monitorRele: true, limitador: true })).toBe('limitador');
    expect(rele({ ...NENHUM, segundoRele: true })).toBe('seguro');
  });

  it('needs a window watchdog for the fast loop', () => {
    const fim = (w: 'simples' | 'janela') =>
      campanha({ ...NENHUM, watchdog: w }).find((r) => r.falha.id === 'laco-acelerado')!.resultado
        .fim;
    expect(fim('simples')).toBe('perigo');
    expect(fim('janela')).toBe('seguro');
  });
});
