import { describe, expect, it } from 'vitest';
import { hexChecksum, hexRecord, intelHex, LOOP_ADDRESS, LOOP_BYTES } from './compilacao';
import { centiCelsius, compute, signedUnsignedLess, wrapSeconds } from './tipos';
import * as ptr from './ponteiros';
import { maxDepth, ramLayout } from './mapa';
import { loopExits } from './volatil';
import { SENSOR, move, structCells } from './estrutura';
import * as fila from './fila';
import { CALL_LINE, INICIO, MAQUINA_C, TABLE_FIRST_LINE, tratar } from './maquina';
import { CASOS, placaNova, tratarLinha, type Defeito } from './parser';

describe('37.1 toolchain', () => {
  it('writes valid Intel HEX records', () => {
    expect(hexRecord(0x04, 0, [0x08, 0x00])).toBe(':020000040800F2');
    expect(hexRecord(0x01, 0, [])).toBe(':00000001FF');
    const lines = intelHex(LOOP_ADDRESS, LOOP_BYTES);
    expect(lines[1]).toBe(':0801C400136883F020031360AF');
    for (const l of lines) {
      const bytes = l
        .slice(1)
        .match(/../g)!
        .map((h) => parseInt(h, 16));
      expect(bytes.reduce((a, b) => a + b, 0) & 0xff).toBe(0);
    }
    expect(hexChecksum([1, 2, 3])).toBe(0xfa);
  });
});

describe('37.2 fixed-width types', () => {
  it('matches the numbers of the lesson', () => {
    expect(compute(200, '+', 100, 'uint8_t').stored).toBe(44);
    expect(compute(127, '+', 1, 'int8_t').stored).toBe(-128);
    expect(compute(0, '-', 1, 'uint16_t').stored).toBe(65535);
    expect(compute(4095, '*', 3300, 'uint16_t').stored).toBe(13513500 % 65536);
    expect(compute(4095, '*', 3300, 'uint32_t').overflow).toBe(false);
    expect(Math.trunc(13513500 / 4095)).toBe(3300);
  });

  it('wraps millisecond counters', () => {
    expect(wrapSeconds(16)).toBeCloseTo(65.536, 3);
    expect(wrapSeconds(32) / 86400).toBeCloseTo(49.71, 2);
  });

  it('compares signed and unsigned the C way', () => {
    expect(signedUnsignedLess(-1, 1)).toBe(false);
  });

  it('converts a 12-bit reading to hundredths of a degree', () => {
    expect(centiCelsius(400)).toBe(2500);
    expect(centiCelsius(401)).toBe(2506);
  });
});

describe('37.4 pointers', () => {
  it('steps by the element size', () => {
    let s = ptr.initial();
    expect(ptr.deref(s)).toBe(100);
    s = ptr.step(s, 1);
    expect(ptr.pointerValue(s)).toBe(0x20000102);
    expect(ptr.deref(s)).toBe(200);
    s = ptr.setElem(ptr.reset(s), 1);
    s = ptr.step(s, 1);
    expect(ptr.pointerValue(s)).toBe(0x20000101);
    // high byte of 100 is 0
    expect(ptr.deref(s)).toBe(0);
  });

  it('reads and corrupts the pointer past the end', () => {
    let s = ptr.step(ptr.initial(), 4);
    expect(ptr.where(s)).toBe('fora-do-vetor');
    // *p now reads the low half of p itself: 0x0108
    expect(ptr.deref(s)).toBe(0x0108);
    s = ptr.write(s, (ptr.deref(s) ?? 0) + 1);
    expect(ptr.pointerValue(s)).toBe(0x20000109);
  });

  it('keeps 300 in two bytes, little endian', () => {
    const s = ptr.initial();
    expect(s.bytes.slice(4, 6)).toEqual([0x2c, 0x01]);
  });
});

describe('37.5 memory map', () => {
  it('adds up the sections of the lesson', () => {
    const all = new Set([
      'codigo',
      'versao',
      'seno',
      'seno-ram',
      'contador',
      'limite',
      'rx',
      'chamadas',
      'malloc',
      'quadro',
    ]);
    const l = ramLayout(all, 0);
    expect(l.data).toBe(516);
    expect(l.bss).toBe(1032);
    expect(l.flash).toBe(2400 + 7 + 512 + 512 + 4);
    // 8192 - 516 - 1032 - 200 - 2048 = 4396 → 68 frames of 64 bytes
    expect(maxDepth(all)).toBe(68);
    expect(ramLayout(all, 69).collision).toBe(true);
    expect(ramLayout(all, 68).collision).toBe(false);
  });
});

describe('37.6 volatile', () => {
  it('hangs only without volatile and with optimization', () => {
    expect(loopExits(false, 'O2')).toBe(false);
    expect(loopExits(false, 'O0')).toBe(true);
    expect(loopExits(true, 'O2')).toBe(true);
  });
});

describe('37.7 struct layout', () => {
  it('pads the sensor record to 12 bytes and 8 when reordered', () => {
    expect(structCells(SENSOR, false).layout.size).toBe(12);
    // temperatura first, then leitura, then the two bytes
    let f = move(SENSOR, 1, -1); // temperatura, ativo, canal, leitura
    f = move(f, 3, -1); // temperatura, ativo, leitura, canal
    f = move(f, 2, -1); // temperatura, leitura, ativo, canal
    expect(structCells(f, false).layout.size).toBe(8);
    expect(structCells(SENSOR, true).layout.size).toBe(8);
  });

  it('stores -125 little endian', () => {
    const { cells } = structCells(SENSOR, false);
    expect(cells.slice(4, 8).map((c) => c.value)).toEqual([0x83, 0xff, 0xff, 0xff]);
    expect(cells[1]!.padding).toBe(true);
  });
});

describe('37.8 ring buffer', () => {
  it('fills, drops and wraps', () => {
    let r = fila.ring(8);
    for (let i = 0; i < 10; i++) r = fila.push(r, 65 + i);
    expect(fila.count(r)).toBe(8);
    expect(r.perdidos).toBe(2);
    r = fila.pop(fila.pop(r));
    expect(r.lidos).toEqual([65, 66]);
    r = fila.push(r, 90);
    expect(r.data[0]).toBe(90);
    expect(fila.count(r)).toBe(7);
  });

  it('keeps the count right when the indices wrap past 255', () => {
    let r = fila.ring(8);
    for (let i = 0; i < 300; i++) r = fila.pop(fila.push(r, i % 256));
    expect(r.escrita).toBe(300 % 256);
    r = fila.push(fila.push(r, 1), 2);
    expect(fila.count(r)).toBe(2);
  });

  it('computes how fast a buffer fills', () => {
    expect(fila.fillTimeMs(64, 115200)).toBeCloseTo(5.56, 2);
  });
});

describe('37.9 table-driven state machine', () => {
  it('runs a full cycle', () => {
    let c = INICIO;
    for (const e of [
      'EV_COMANDO',
      'EV_FIM_ABERTO',
      'EV_PAUSA',
      'EV_FOTOCELULA',
      'EV_FIM_ABERTO',
    ] as const) {
      c = tratar(c, e).central;
    }
    expect(c.estado).toBe('ABERTO');
  });

  it('keeps the gate open while the beam is cut', () => {
    const c = tratar({ ...INICIO, estado: 'ABERTO', feixeLivre: false }, 'EV_PAUSA').central;
    expect(c.estado).toBe('ABERTO');
  });

  it('ignores events with no row and reverses from PARADO', () => {
    expect(tratar(INICIO, 'EV_PAUSA').linha).toBe(-1);
    let c = tratar(INICIO, 'EV_COMANDO').central;
    c = tratar(c, 'EV_COMANDO').central;
    expect(c.estado).toBe('PARADO');
    expect(tratar(c, 'EV_COMANDO').central.estado).toBe('FECHANDO');
  });

  it('puts the table rows on the highlighted lines', () => {
    const lines = MAQUINA_C.split('\n');
    expect(lines[TABLE_FIRST_LINE - 1]).toContain('FECHADO');
    expect(lines[CALL_LINE - 1]).toContain('tabela[i].acao()');
  });
});

function sessao(d: Defeito, linhas: string[], crlf = false) {
  let p = placaNova();
  const saida: string[] = [];
  for (const l of linhas) {
    const s = tratarLinha(l, p, d, crlf);
    p = s.placa;
    saida.push(...s.linhas.map((x) => x.text));
  }
  return { p, saida };
}

describe('37.11 parser workshop', () => {
  it('the reference version handles the protocol', () => {
    const { p, saida } = sessao(
      'nenhum',
      ['LIGA 1', 'PWM  2 40', 'liga 5', 'PWM 1 300', 'PWM 1 abc', 'STATUS', 'X'.repeat(40)],
      true,
    );
    expect(saida).toEqual([
      'OK',
      'OK',
      'ERRO canal invalido',
      'ERRO valor invalido',
      'ERRO valor invalido',
      'C1=LIG:0% C2=DES:40% C3=DES:0% C4=DES:0%',
      'ERRO linha longa',
    ]);
    expect(p.reinicios).toBe(0);
  });

  it('each faulty board shows its complaint', () => {
    expect(sessao('indice', ['LIGA 5']).p.pwm[0]).toBe(1);
    expect(sessao('atoi', ['PWM 2 abc']).saida).toEqual(['OK']);
    expect(sessao('cr', ['STATUS'], true).saida).toEqual(['ERRO comando desconhecido']);
    expect(sessao('linha-longa', ['A'.repeat(40)]).p.reinicios).toBe(1);
    expect(sessao('espacos', ['PWM  3 40']).saida).toEqual(['ERRO canal invalido']);
    expect(sessao('pwm-8-bits', ['PWM 1 300']).p.pwm[0]).toBe(44);
    expect(sessao('pwm-8-bits', ['PWM 1 150']).saida).toEqual(['ERRO valor invalido']);
    expect(sessao('resposta-curta', ['STATUS']).saida[0]).toBe('C1=DES:0% C2=DE');
  });

  it('every case has exactly one right answer', () => {
    for (const c of CASOS) expect(c.opcoes.filter((o) => o.certo)).toHaveLength(1);
  });
});
