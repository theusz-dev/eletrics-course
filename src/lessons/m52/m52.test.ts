import { describe, expect, it } from 'vitest';
import { CASOS_LIMITE, VEREDITOS } from './limites';
import { acertos, FUNCOES as FUNCOES_PLACA, PECAS, PLACA } from './placa';
import * as uart from './uart';
import * as flash from './flash';
import * as gh from './ghidra';
import * as proto from './protocolo';
import * as diff from './diff';
import * as inv from './investigacao';

describe('52.1 limits', () => {
  it('every case has a valid verdict and a reason', () => {
    const ids = VEREDITOS.map((v) => v.id);
    for (const c of CASOS_LIMITE) {
      expect(ids).toContain(c.certo);
      expect(c.porque.length).toBeGreaterThan(40);
    }
    expect(new Set(CASOS_LIMITE.map((c) => c.id)).size).toBe(CASOS_LIMITE.length);
    for (const v of ids) expect(CASOS_LIMITE.some((c) => c.certo === v)).toBe(true);
  });
});

describe('52.2 board map', () => {
  it('places every part on the board with a known function', () => {
    const fns = FUNCOES_PLACA.map((f) => f.id);
    for (const p of PECAS) {
      expect(fns).toContain(p.funcao);
      expect(p.at[0] - p.size[0] / 2).toBeGreaterThanOrEqual(0);
      expect(p.at[0] + p.size[0] / 2).toBeLessThanOrEqual(PLACA.largura);
      expect(p.at[1] - p.size[1] / 2).toBeGreaterThanOrEqual(0);
      expect(p.at[1] + p.size[1] / 2).toBeLessThanOrEqual(PLACA.altura);
    }
  });

  it('counts right answers', () => {
    const all = Object.fromEntries(PECAS.map((p) => [p.ref, p.funcao]));
    expect(acertos(all)).toBe(PECAS.length);
    expect(acertos({ U1: 'flash-spi' })).toBe(0);
  });
});

describe('52.3 UART', () => {
  it('frames a byte as 8N1, LSB first', () => {
    expect(uart.quadro(0x41)).toEqual([0, 1, 0, 0, 0, 0, 0, 1, 0, 1]);
  });

  it('finds the baud rate from the shortest pulse', () => {
    const us = uart.menorPulso(uart.ONDA_TX);
    expect(us).toBeCloseTo(8.68, 2);
    expect(uart.baudDoPulso(us).padrao).toBe(115_200);
    expect(uart.baudDoPulso(17.36).padrao).toBe(57_600);
  });

  it('decodes the boot message only at the right rate', () => {
    const ok = uart.decode(uart.ONDA_TX, 115_200);
    expect(ok.texto).toBe('CTRL-4 v1.3\nflash EF4016 ok\n> ');
    expect(ok.errosDeQuadro).toBe(0);
    for (const b of [9_600, 57_600, 230_400]) {
      const bad = uart.decode(uart.ONDA_TX, b);
      expect(bad.texto).not.toContain('CTRL');
      expect(bad.errosDeQuadro).toBeGreaterThan(0);
    }
  });

  it('gives each pad its multimeter signature', () => {
    expect(uart.continuidade('gnd')).toBe('bipa');
    expect(uart.continuidadeRegulador('vcc')).toBe('bipa');
    expect(uart.tensaoNoBoot('tx').oscila).toBe(true);
    expect(uart.tensaoNoBoot('rx').oscila).toBe(false);
    expect(uart.captura('tx')).toBe(uart.ONDA_TX);
  });
});

describe('52.4 flash image', () => {
  it('reads the JEDEC capacity', () => {
    expect(flash.capacidadeJedec(flash.JEDEC.capacidade)).toBe(flash.TAMANHO_FLASH);
    expect(flash.N_BLOCOS).toBe(64);
  });

  it('has the entropy of each kind of region', () => {
    const h = flash.entropias();
    expect(h[0]).toBeLessThan(1);
    expect(h[1]).toBeGreaterThan(6);
    expect(h[1]).toBeLessThan(7.5);
    expect(h[5]).toBeGreaterThan(3.5);
    expect(h[5]).toBeLessThan(5);
    expect(h[16]).toBeGreaterThan(7.9);
    expect(h[40]).toBe(0);
    expect(flash.entropia([0, 1, 2, 3])).toBe(2);
  });

  it('shows the table, the config and the magic numbers', () => {
    const s0 = flash.strings(flash.amostra(0)).map((s) => s.texto);
    expect(s0).toContain('PTBL');
    expect(s0).toContain('nome=estufa-norte');
    expect(flash.amostra(1).slice(0, 4)).toEqual([0x43, 0x54, 0x34, 0x46]);
    expect(flash.amostra(16).slice(0, 2)).toEqual([0x1f, 0x8b]);
    expect(flash.hexdump(flash.amostra(1), 0x10000, 1)[0]).toMatch(/^010000 {2}43 54 34 46/);
  });

  it('asks about blocks of the right region', () => {
    for (const q of flash.PERGUNTAS_FLASH) expect(flash.regiaoDoBloco(q.bloco)).toBe(q.certo);
  });
});

describe('52.5 Ghidra', () => {
  it('only the right base makes the vectors land in the image', () => {
    expect(gh.carregar(0x08000000).dentro).toBe(gh.carregar(0x08000000).total);
    expect(gh.carregar(0).dentro).toBe(0);
    expect(gh.carregar(0x20000000).dentro).toBe(0);
    expect(gh.carregar(0x08000000).pilhaNaRam).toBe(true);
    expect(gh.enderecoDoCodigo(0x080001ed)).toBe(0x080001ec);
    expect(gh.VETOR_USART1.offset).toBe(gh.VETOR_USART1.indice * 4);
  });

  it('names the registers of the decompiled function', () => {
    for (const c of gh.CONSTANTES) {
      expect(gh.registrador(c.endereco)).toBe(c.opcoes[0]);
      expect(gh.FUN_UART).toContain(`0x${c.endereco.toString(16)}`);
    }
    expect(gh.registrador(0x4001100c)).toBe('USART1->CR1');
    expect(Math.round(gh.baudDoBrr(16e6, 0x8b))).toBe(115_108);
    expect(Math.abs(gh.baudDoBrr(16e6, 0x8b) / 115_200 - 1)).toBeLessThan(0.001);
  });

  it('decodes the GPIO and USART bit values', () => {
    // PA9 and PA10 in alternate function mode (0b10) in MODER.
    expect((2 << 18) | (2 << 20)).toBe(0x280000);
    expect(~((0xf << 18) >>> 0) >>> 0).toBe(0xffc3ffff);
    // AF7 on pins 9 and 10 in AFRH.
    expect((7 << 4) | (7 << 8)).toBe(0x770);
    // CR1: UE (13), RXNEIE (5), TE (3), RE (2).
    expect((1 << 13) | (1 << 5) | (1 << 3) | (1 << 2)).toBe(0x202c);
  });

  it('agrees with the addresses of the diff model', () => {
    const a = diff.enderecos('1.3');
    expect(gh.VETORES[1]!.valor).toBe(a.Reset_Handler! | 1);
    expect(gh.VETORES[2]!.valor).toBe(a.Default_Handler! | 1);
    expect(gh.VETORES[15]!.valor).toBe(a.SysTick_Handler! | 1);
    expect(gh.VETOR_USART1.valor).toBe(a.USART1_IRQHandler! | 1);
    expect(gh.FUN_UART).toContain(`FUN_0${a.uart1_init!.toString(16)}`);
  });
});

describe('52.6 protocol', () => {
  it('answers like the 37.11 parser, without help', () => {
    let p = proto.placaNova();
    const say = (l: string) => {
      const s = proto.responder(l, p);
      p = s.placa;
      return s.linhas.map((x) => x.text).join('|');
    };
    expect(say('AJUDA')).toBe('ERRO comando desconhecido');
    expect(say('LIGA 4')).toBe('OK');
    expect(say('LIGA 5')).toBe('ERRO canal invalido');
    expect(say('PWM 1 100')).toBe('OK');
    expect(say('PWM 1 101')).toBe('ERRO valor invalido');
    expect(say('PWM 1')).toBe('ERRO valor invalido');
    expect(say('A'.repeat(32))).toBe('ERRO comando desconhecido');
    expect(say('A'.repeat(33))).toBe('ERRO linha longa');
    expect(say('A'.repeat(36))).toBe('ERRO linha longa');
    expect(say('A'.repeat(40))).toContain('reiniciou');
    p = proto.placaNova();
    say('PWM 1 100');
    say('LIGA 4');
    expect(say('STATUS')).toBe('C1=DES:100% C2=DES:0% C3=DES:0% C4=LIG:0%');
  });

  it('points the table at the strings and handlers', () => {
    const a = diff.enderecos('1.3');
    expect(proto.TABELA_ENDERECO).toBe(a.tabela_comandos);
    // Buffer at 0x20000020, counter at 0x20000044 (RECEBER_13).
    expect(0x20000044 - 0x20000020).toBe(proto.FOLGA_LINHA);
    expect(diff.RECEBER_13).toContain('DAT_20000044 + 0x20000020');
    expect(proto.TABELA.map((e) => proto.textoEm(e.nome))).toEqual([
      'LIGA',
      'DESLIGA',
      'PWM',
      'STATUS',
    ]);
    expect(proto.TABELA.map((e) => e.funcao)).toEqual(
      ['cmd_liga', 'cmd_desliga', 'cmd_pwm', 'cmd_status'].map((n) => a[n]! | 1),
    );
    expect(proto.conferir({ canais: 4, pwm: 100, linha: 32, args: 2 }).every((x) => x.certo)).toBe(
      true,
    );
  });
});

describe('52.7 diff', () => {
  it('finds one real change among shifted functions', () => {
    const d = diff.diffFuncoes();
    expect(d.filter((x) => x.estado === 'mudou').map((x) => x.nome)).toEqual([
      'parser_receber_byte',
    ]);
    expect(d.filter((x) => x.estado === 'so-enderecos').map((x) => x.nome)).toEqual([
      'parser_tratar_linha',
      'tabela_comandos',
    ]);
    const r = d.find((x) => x.nome === 'parser_receber_byte')!;
    expect(r.tamanho14 - r.tamanho13).toBe(6);
  });

  it('makes a byte diff look like almost everything changed', () => {
    const b = diff.diffBytes();
    expect(b.total).toBe(diff.imagem('1.4').length);
    expect(b.diferentes / b.total).toBeGreaterThan(0.4);
  });

  it('starts the code where the M37 map put main and Reset_Handler', () => {
    const a = diff.enderecos('1.3');
    expect(a.main).toBe(0x080001c4);
    expect(a.Reset_Handler).toBe(0x080001ec);
    expect(diff.RECEBER_13).toContain(`FUN_0${a.parser_receber_byte!.toString(16)}`);
    expect(diff.RECEBER_13).toContain(`FUN_0${a.parser_tratar_linha!.toString(16)}`);
    expect(diff.RECEBER_14).toContain(
      `FUN_0${diff.enderecos('1.4').parser_tratar_linha!.toString(16)}`,
    );
    const lines = diff.RECEBER_14.split('\n');
    expect(lines[diff.LINHAS_NOVAS[0]! - 1]).toContain('0x1f <');
  });
});

describe('52.8 workshop', () => {
  it('decodes the logger boot at 57.600 bit/s', () => {
    expect(uart.menorPulso(inv.ONDA_LOGGER)).toBeCloseTo(inv.PULSO_LOGGER_US, 6);
    expect(inv.PULSO_LOGGER_US).toBeCloseTo(17.36, 2);
    expect(uart.decode(inv.ONDA_LOGGER, 57_600).texto).toContain('flash EF4017');
    expect(uart.decode(inv.ONDA_LOGGER, 115_200).texto).not.toContain('LOGGER');
    expect(2 ** 0x17 / 2 ** 20).toBe(inv.LOGGER.flashMB);
  });

  it('answers the logger protocol with its limits', () => {
    let s = inv.loggerNovo();
    const say = (l: string) => {
      const r = inv.logger(l, s);
      s = r.estado;
      return r.linhas.map((x) => x.text);
    };
    expect(say('INTERVALO 9')).toEqual(['ERRO faixa']);
    expect(say('INTERVALO 10')).toEqual(['OK']);
    expect(say('INTERVALO 3601')).toEqual(['ERRO faixa']);
    expect(say('INTERVALO 3600')).toEqual(['OK']);
    expect(say('INTERVALO')).toEqual(['INTERVALO 3600']);
    expect(say('DUMP 16')).toHaveLength(16);
    expect(say('DUMP 17')).toEqual(['ERRO faixa']);
    expect(say('TEMP?')[0]).toBe('T1=24.50 T2=25.12 T3=18.75 T4=-3.20');
    expect(say('LIGA 1')).toEqual(['ERRO comando']);
  });

  it('checks the report fields', () => {
    const all = Object.fromEntries(inv.CAMPOS.map((c) => [c.id, String(c.resposta)]));
    expect(inv.CAMPOS.every((c) => inv.confere(c, all[c.id]))).toBe(true);
    expect(
      inv.confere(
        inv.CAMPOS.find((c) => c.id === 'baud')!,
        '57.600',
      ),
    ).toBe(true);
    const md = inv.relatorio(all);
    expect(md).toContain('57.600 bit/s');
    expect(md).not.toContain('conferir');
    expect(inv.relatorio({})).toContain('(não investigado)');
  });
});
