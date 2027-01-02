import { describe, expect, it } from 'vitest';
import { SITUACOES } from './escolha';
import { driftAtLastBit, uartScenario } from './uart';
import { checkPullUp, i2cCapture, maxPullUp, minPullUp, riseTime } from './i2c';
import { FLASH_ID, flashApply, freshFlash, readIdCapture } from './spi';
import { bitTiming, compatible, nodeState, sendFrames } from './can';
import { crc8, naive, robust } from './driver';
import { CASES } from './analisador';
import { ENUMERATION } from './usb';
import { LOGGER_CASES, runLogger } from './bancada';

describe('choosing a protocol', () => {
  it('has five situations with distinct answers', () => {
    expect(new Set(SITUACOES.map((s) => s.certo)).size).toBe(5);
  });
});

describe('uart', () => {
  it('survives a few per cent of clock error and breaks beyond', () => {
    expect(uartScenario('Oi', 0, 'nenhuma').ok).toBe(true);
    expect(uartScenario('Oi', 4, 'nenhuma').ok).toBe(true);
    expect(uartScenario('Oi', 6, 'nenhuma').ok).toBe(false);
    expect(uartScenario('Oi', -6, 'nenhuma').ok).toBe(false);
  });
  it('an RS-485 driver released early breaks the last byte', () => {
    const s = uartScenario('Oi', 0, 'nenhuma', true);
    expect(s.errors).toBe(1);
    expect(s.ok).toBe(false);
  });
  it('accumulates half a bit of drift at 5 %', () => {
    expect(driftAtLastBit(5)).toBeCloseTo(0.475, 3);
  });
});

describe('i2c', () => {
  it('computes rise time and pull-up limits', () => {
    expect(riseTime(4700, 200e-12) * 1e9).toBeCloseTo(796, 0);
    expect(minPullUp()).toBeCloseTo(966.7, 1);
    expect(maxPullUp('rapido', 200e-12)).toBeCloseTo(1770, -1);
    expect(checkPullUp('padrao', 4700, 200e-12).ok).toBe(true);
    expect(checkPullUp('rapido', 4700, 200e-12).tooWeak).toBe(true);
    expect(checkPullUp('rapido', 470, 200e-12).tooStrong).toBe(true);
  });
  it('shows a NACK for the shifted address', () => {
    const labels = i2cCapture('deslocado').annotations.map((a) => a.label);
    expect(labels).toContain('0x08 escrita');
    expect(labels).toContain('NACK');
  });
});

describe('spi and flash', () => {
  it('reads the ID only in a compatible mode', () => {
    expect(readIdCapture(0, 0).ok).toBe(true);
    expect(readIdCapture(0, 3).ok).toBe(true); // modes 0 and 3 sample on the same edge
    expect(readIdCapture(0, 1).ok).toBe(false);
    expect(readIdCapture(0, 1).read).toEqual([0x4e, 0x80, 0x2f]);
    expect(FLASH_ID).toHaveLength(3);
  });
  it('programs only after write enable and only clears bits', () => {
    const m = freshFlash();
    expect(flashApply(m, false, { op: 'program', addr: 0, data: [0x12] }).mem[0]).toBe(0xff);
    const a = flashApply(m, true, { op: 'program', addr: 0, data: [0xf0] });
    expect(a.wel).toBe(false);
    expect(flashApply(a.mem, true, { op: 'program', addr: 0, data: [0x0f] }).mem[0]).toBe(0x00);
    const e = flashApply(a.mem, true, { op: 'erase', addr: 3 });
    expect(e.mem[0]).toBe(0xff);
  });
  it('wraps inside the page', () => {
    const r = flashApply(freshFlash(), true, { op: 'program', addr: 14, data: [1, 2, 3, 4] });
    expect(r.mem[14]).toBe(1);
    expect(r.mem[0]).toBe(3);
    expect(r.mem[16]).toBe(0xff);
  });
});

describe('can', () => {
  it('computes 500 kbit/s with sample point at 87,5 %', () => {
    const r = bitTiming({ fclk: 42e6, prescaler: 6, seg1: 11, seg2: 2 });
    expect(r.bitrate).toBe(500_000);
    expect(r.samplePoint).toBeCloseTo(0.857, 3);
    const s = bitTiming({ fclk: 42e6, prescaler: 3, seg1: 24, seg2: 3 });
    expect(s.bitrate).toBe(500_000);
    expect(s.samplePoint).toBeCloseTo(0.893, 3);
    expect(compatible(r, s).ok).toBe(true);
    expect(compatible(r, bitTiming({ fclk: 42e6, prescaler: 7, seg1: 11, seg2: 2 })).ok).toBe(
      false,
    );
  });
  it('goes error passive at 128 and bus-off at 256', () => {
    expect(nodeState(127)).toBe('ativo');
    expect(nodeState(128)).toBe('passivo');
    expect(sendFrames(0, Array(32).fill(false)).state).toBe('bus-off');
    expect(sendFrames(0, Array(16).fill(false)).state).toBe('passivo');
  });
});

describe('driver', () => {
  it('computes the usual CRC-8 check value', () => {
    expect(crc8([0xbe, 0xef])).toBe(0x92);
  });
  it('the naive driver is fooled or hangs; the robust one reports', () => {
    expect(naive('ausente').fooled).toBe(true);
    expect(naive('crc').fooled).toBe(true);
    expect(naive('travado').hung).toBe(true);
    expect(robust('ausente').status).toBe('ERRO_NACK');
    expect(robust('crc').status).toBe('OK');
    expect(robust('travado').hung).toBe(false);
    expect(robust('nenhuma').shown).toBe('24,3 °C e 51,2 %');
  });
});

describe('captures and usb', () => {
  it('each capture has annotations and a valid answer', () => {
    for (const c of CASES) {
      expect(c.capture.traces.length).toBeGreaterThan(0);
      expect(c.options[c.answer]).toBeDefined();
    }
    expect(
      CASES.find((c) => c.id === 'cs')!.capture.annotations.every((a) => a.label === '0xFF'),
    ).toBe(true);
  });
  it('sets the address before reading the configuration', () => {
    const i = ENUMERATION.findIndex((s) => s.title.startsWith('SET_ADDRESS'));
    const j = ENUMERATION.findIndex((s) => s.title.includes('configuração'));
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(i);
  });
});

describe('logger bench', () => {
  it('the reference build saves four good records', () => {
    const r = runLogger('nenhum');
    expect(r.ok).toBe(true);
    expect(r.saved[0]).toBe('#0: 22,5 °C, 48,0 %');
  });
  it('every bug changes the outcome', () => {
    for (const c of LOGGER_CASES) expect(runLogger(c.bug).ok).toBe(false);
    expect(runLogger('sem-wren').saved.every((l) => l.endsWith('vazio'))).toBe(true);
    expect(runLogger('virada-de-pagina').saved[0]).toContain('corrompido');
  });
});
