import { describe, expect, it } from 'vitest';
import { BLOCOS, MISSOES, areaNaPlaca, blocoDaPeca, conferirMissao } from './esquema';
import { BROWNOUT, simular } from './alimentacao';
import { bootByte, bootEsp32, bootStm32, capacitorDeCarga } from './boot';
import { acionar, entrada5V } from './pinos';
import { borda, captura, capturas, fRingue, picoDaBorda, resumo, PRINTF } from './latencia';
import {
  correnteMedia,
  correnteSono,
  duracaoHoras,
  formatarDuracao,
  leituraMultimetro,
} from './consumo';
import { PASSOS, executar, queimou } from './bringup';
import { CASOS, transicoes } from './ruido';
import { DIAGNOSTICOS, PLACAS, conferir, ler } from './oficina';

describe('39.1 schematic and board', () => {
  it('every mission points to a block and every part has one block', () => {
    for (const m of MISSOES) expect(BLOCOS.some((b) => b.id === m.bloco)).toBe(true);
    expect(MISSOES.map((m, i) => conferirMissao(i, m.bloco)).every(Boolean)).toBe(true);
    expect(conferirMissao(0, 'clock')).toBe(false);
    const refs = BLOCOS.flatMap((b) => b.pecas.map((p) => p.ref));
    expect(new Set(refs).size).toBe(refs.length);
    expect(blocoDaPeca('R5')).toBe('perifericos');
    expect(blocoDaPeca('Y1')).toBe('clock');
  });

  it('keeps the blocks inside the board and off the chip', () => {
    for (const b of BLOCOS) {
      const [x, y, w, h] = areaNaPlaca(b);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y + h).toBeLessThanOrEqual(280);
      expect(x + w).toBeLessThanOrEqual(400);
    }
  });
});

describe('39.2 brown-out when the Wi-Fi transmits', () => {
  it('resets only with the long cable and 10 µF', () => {
    expect(simular('longo', 10).brownout).not.toBeNull();
    expect(simular('longo', 100).brownout).toBeNull();
    expect(simular('curto', 10).brownout).toBeNull();
    expect(simular('curto', 10).vMin).toBeCloseTo(3.09, 1);
    expect(simular('longo', 100).vMin).toBeGreaterThan(3.1);
    expect(simular('longo', 100).vMin).toBeLessThan(3.2);
    expect(simular('longo', 10).vMin).toBeLessThan(BROWNOUT);
  });

  it('matches ΔI·τ/C of the lesson', () => {
    expect(simular('longo', 10).quedaEstimada).toBeCloseTo(1.86, 2);
    expect(simular('longo', 100).quedaEstimada).toBeCloseTo(0.186, 3);
    expect(simular('curto', 10).quedaEstimada).toBeCloseTo(0.31, 2);
  });
});

describe('39.3 boot pins', () => {
  it('prints the boot bytes of the ESP32 ROM', () => {
    expect(bootByte({ gpio0: 'solto', gpio12: 'solto', gpio15: 'solto' })).toBe(0x13);
    expect(bootByte({ gpio0: 'botao', gpio12: 'solto', gpio15: 'solto' })).toBe(0x03);
    expect(bootByte({ gpio0: 'solto', gpio12: 'pullup', gpio15: 'solto' })).toBe(0x33);
  });

  it('decides the boot mode', () => {
    expect(bootEsp32({ gpio0: 'solto', gpio12: 'solto', gpio15: 'solto' }).modo).toBe('normal');
    expect(bootEsp32({ gpio0: 'botao', gpio12: 'solto', gpio15: 'solto' }).modo).toBe('gravacao');
    const e = bootEsp32({ gpio0: 'solto', gpio12: 'pullup', gpio15: 'solto' });
    expect(e.modo).toBe('erro-flash');
    expect(e.log.join('\n')).toContain('flash read err');
    expect(bootEsp32({ gpio0: 'solto', gpio12: 'solto', gpio15: 'terra' }).roda).toBe(true);
  });

  it('a floating BOOT0 sometimes runs the bootloader', () => {
    expect(bootStm32('pulldown', 3).destino).toBe('flash');
    expect(bootStm32('pullup', 0).destino).toBe('bootloader');
    const dez = Array.from({ length: 10 }, (_, i) => bootStm32('solto', i).destino);
    expect(dez.filter((d) => d === 'bootloader')).toHaveLength(4);
    expect(bootStm32('solto', 0).destino).toBe('flash');
    expect(bootStm32('solto', 2).destino).toBe('bootloader');
  });

  it('computes the crystal load capacitors of the lesson', () => {
    expect(capacitorDeCarga(9, 3)).toBe(12);
    expect(capacitorDeCarga(10, 3)).toBe(14);
  });
});

describe('39.4 pins in the real world', () => {
  it('matches the LED currents of the lesson', () => {
    expect(acionar('led', 'direto', 0, false).iPino).toBeCloseTo(0.026, 3);
    expect(acionar('led', 'direto', 0, false).veredito).toBe('queima');
    expect(acionar('led', 'direto', 100, false).veredito).toBe('alerta');
    expect(acionar('led', 'direto', 330, false).iPino).toBeCloseTo(3.42e-3, 5);
    expect(acionar('led', 'direto', 330, false).veredito).toBe('ok');
  });

  it('a relay on the pin does not close, with a transistor it does', () => {
    const d = acionar('rele', 'direto', 0, true);
    expect(d.iPino).toBeCloseTo(0.0275, 4);
    expect(d.funciona).toBe(false);
    const t = acionar('rele', 'npn', 0, true);
    expect(t.iPino).toBeCloseTo(2.43e-3, 5);
    expect(t.iCarga).toBeCloseTo(0.0686, 4);
    expect(t.veredito).toBe('ok');
    expect(acionar('rele', 'npn', 0, false).pico).toBe(true);
  });

  it('only a logic-level MOSFET drives the 12 V strip', () => {
    expect(acionar('fita', 'mosfet-logico', 0, false).funciona).toBe(true);
    expect(acionar('fita', 'mosfet-logico', 0, false).pChave).toBeCloseTo(0.04, 3);
    expect(acionar('fita', 'mosfet-comum', 0, false).pChave).toBeCloseTo(3, 3);
    expect(acionar('fita', 'npn', 0, false).funciona).toBe(false);
  });

  it('protects an input from 5 V', () => {
    expect(entrada5V('direto').iInjetada).toBeCloseTo(0.028, 3);
    expect(entrada5V('serie').iInjetada).toBeCloseTo(0.139e-3, 5);
    expect(entrada5V('divisor').vPino).toBeCloseTo(3.33, 2);
  });
});

describe('39.5 interrupt latency', () => {
  it('matches the cycle counts of the lesson', () => {
    expect(captura(16, 'sozinha', 'flag', 0).latencia).toBeCloseTo(1.125e-6, 9);
    expect(captura(64, 'sozinha', 'flag', 0).latencia).toBeCloseTo(0.28125e-6, 9);
    expect(captura(16, 'sozinha', 'flag', 0).duracao).toBeCloseTo(2.875e-6, 9);
    expect(PRINTF).toBeCloseTo(1.736e-3, 5);
  });

  it('shows jitter only with something else running', () => {
    expect(resumo(capturas(16, 'sozinha', 'flag')).jitter).toBeCloseTo(0, 12);
    const r = resumo(capturas(16, 'critica', 'flag'));
    expect(r.max).toBeGreaterThan(30e-6);
    expect(r.max).toBeLessThan(41.2e-6);
    expect(resumo(capturas(16, 'prioridade', 'flag')).max).toBeLessThan(21.2e-6);
  });

  it('rings with a long ground lead', () => {
    expect(fRingue('jacare')).toBeGreaterThan(110e6);
    expect(fRingue('jacare')).toBeLessThan(125e6);
    expect(picoDaBorda('jacare')).toBeGreaterThan(4);
    expect(picoDaBorda('mola')).toBeLessThan(3.45);
    expect(borda('mola')[0]![1]).toBe(0);
  });
});

describe('39.6 current profile', () => {
  it('matches the numbers of the lesson', () => {
    expect(correnteSono({})).toBeCloseTo(7.043e-3, 6);
    expect(correnteSono({ led: true, ldo: true })).toBeCloseTo(144e-6, 7);
    const tudo = { led: true, ldo: true, divisor: true, sensor: true };
    expect(correnteSono(tudo)).toBeCloseTo(5.5e-6, 8);
    expect(correnteMedia(tudo)).toBeCloseTo(27.5e-6, 8);
    expect(formatarDuracao(duracaoHoras(tudo))).toBe('4,2 anos');
    expect(formatarDuracao(duracaoHoras({}))).toBe('6 dias');
    expect(formatarDuracao(duracaoHoras({ led: true, ldo: true }))).toBe('251 dias');
  });

  it('the µA range resets the board on every transmission', () => {
    expect(
      leituraMultimetro('ua', { led: true, ldo: true, divisor: true, sensor: true }).visor,
    ).toBe('5,5 µA');
    expect(leituraMultimetro('ua', {}).reinicia).toBe(true);
    expect(leituraMultimetro('ma', {}).reinicia).toBe(false);
    expect(
      leituraMultimetro('ma', { led: true, ldo: true, divisor: true, sensor: true }).visor,
    ).toBe('0,01 mA');
  });
});

describe('39.7 bring-up', () => {
  it('the good board passes every step', () => {
    for (const p of PASSOS) expect(executar('placa-1', p.id, true, []).ok).toBe(true);
  });

  it('the current limit saves the board with a short', () => {
    expect(executar('placa-2', 'resistencia', true, []).ok).toBe(false);
    expect(executar('placa-2', 'energizar', true, []).ok).toBe(false);
    expect(queimou('placa-2', 'energizar', true, [])).toBe(false);
    expect(queimou('placa-2', 'energizar', false, [])).toBe(true);
    expect(executar('placa-2', 'energizar', false, ['resistencia']).ok).toBe(true);
  });

  it('each faulty board fails at one step', () => {
    const falhas = (b: 'placa-3' | 'placa-4') =>
      PASSOS.filter((p) => !executar(b, p.id, true, []).ok).map((p) => p.id);
    expect(falhas('placa-3')).toEqual(['clock']);
    expect(falhas('placa-4')).toEqual(['perifericos']);
  });
});

describe('39.8 noise that looks like a bug', () => {
  it('each case has one right diagnosis', () => {
    for (const c of CASOS) expect(c.opcoes.filter((o) => o.certo)).toHaveLength(1);
  });

  it('the floating input toggles and the fixed one does not', () => {
    const pino = CASOS[0]!.pontos[0]!;
    expect(transicoes(pino.onda(false), 2.31, 0.99)).toBeGreaterThanOrEqual(5);
    expect(transicoes(pino.onda(true), 2.31, 0.99)).toBe(0);
  });
});

describe('39.9 workshop bench', () => {
  it('each board has a distinct defect among the diagnoses', () => {
    const d = PLACAS.map((p) => p.defeito);
    expect(new Set(d).size).toBe(6);
    for (const p of PLACAS) {
      expect(DIAGNOSTICOS.some((x) => x.id === p.defeito)).toBe(true);
      expect(conferir(p, p.defeito)).toBe(true);
    }
    expect(PLACAS.filter((p) => p.tipo === 'projeto')).toHaveLength(3);
  });

  it('the readings point to the defect', () => {
    expect(ler(PLACAS[0]!, 'ohm', '3v3')).toContain('0,3 Ω');
    expect(ler(PLACAS[1]!, 'ohm', 'vdda')).toContain('Aberto');
    expect(ler(PLACAS[2]!, 'scope', 'osc')).toContain('não oscila');
    expect(ler(PLACAS[4]!, 'scope', 'sda')).toContain('SCL');
    expect(ler(PLACAS[5]!, 'volt', 'led')).toContain('Alterna');
    expect(ler(PLACAS[5]!, 'ohm', 'led')).toContain('OL');
  });
});
