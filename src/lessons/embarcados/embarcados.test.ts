import { describe, expect, it } from 'vitest';
import {
  applyBitOp,
  fieldMask,
  fromBytes,
  intType,
  overflows,
  range,
  readField,
  toBinary,
  toBytes,
  toHex,
  wrap,
} from './bits';
import {
  layoutStruct,
  memoryCells,
  sectionTotals,
  sortByAlignment,
  type Declaration,
} from './memoria';

describe('fixed-width integers', () => {
  it('knows the range of each type', () => {
    expect(range(intType('uint8_t'))).toEqual({ min: 0, max: 255 });
    expect(range(intType('int8_t'))).toEqual({ min: -128, max: 127 });
    expect(range(intType('int16_t'))).toEqual({ min: -32768, max: 32767 });
    expect(range(intType('uint32_t'))).toEqual({ min: 0, max: 4294967295 });
  });

  it('wraps like the hardware', () => {
    expect(wrap(256, intType('uint8_t'))).toBe(0);
    expect(wrap(255 + 1, intType('uint8_t'))).toBe(0);
    expect(wrap(200, intType('int8_t'))).toBe(-56);
    expect(wrap(-1, intType('uint16_t'))).toBe(65535);
    expect(wrap(32767 + 1, intType('int16_t'))).toBe(-32768);
    expect(wrap(4294967296 + 5, intType('uint32_t'))).toBe(5);
    expect(overflows(300, intType('uint8_t'))).toBe(true);
    expect(overflows(127, intType('int8_t'))).toBe(false);
  });

  it('prints binary and hex', () => {
    expect(toBinary(5, 8)).toBe('0000 0101');
    expect(toBinary(-1, 8)).toBe('1111 1111');
    expect(toHex(255, 16)).toBe('0x00FF');
    expect(toHex(-56, 8)).toBe('0xC8');
  });
});

describe('bit operations', () => {
  it('sets, clears, toggles and tests', () => {
    expect(applyBitOp(0, 'set', 5).value).toBe(0x20);
    expect(applyBitOp(0xff, 'clear', 0).value).toBe(0xfe);
    expect(applyBitOp(0x20, 'toggle', 5).value).toBe(0);
    expect(applyBitOp(0x20, 'test', 5).test).toBe(true);
    expect(applyBitOp(0, 'set', 31).value).toBe(0x80000000);
    expect(applyBitOp(0, 'set', 5, { name: 'GPIOA->ODR' }).code).toBe('GPIOA->ODR |= (1u << 5);');
  });

  it('writes and reads fields', () => {
    expect(fieldMask(4, 2)).toBe(0x30);
    const r = applyBitOp(0xffffffff, 'write-field', 10, { width: 2, fieldValue: 1 });
    expect(readField(r.value, 10, 2)).toBe(1);
    expect(r.value).toBe(0xfffff7ff);
    expect(r.code).toBe('REG = (REG & ~(0x3u << 10)) | (1u << 10);');
  });

  it('stores bytes little endian', () => {
    expect(toBytes(0x12345678, 4)).toEqual([0x78, 0x56, 0x34, 0x12]);
    expect(toBytes(0x12345678, 4, 'big')).toEqual([0x12, 0x34, 0x56, 0x78]);
    expect(fromBytes([0x78, 0x56, 0x34, 0x12])).toBe(0x12345678);
  });
});

describe('struct layout', () => {
  const sensor = [
    { name: 'ativo', type: 'bool' as const },
    { name: 'temperatura', type: 'int32_t' as const },
    { name: 'canal', type: 'uint8_t' as const },
    { name: 'leitura', type: 'uint16_t' as const },
  ];

  it('pads like a Cortex-M compiler', () => {
    const l = layoutStruct(sensor);
    expect(l.fields.map((f) => f.offset)).toEqual([0, 4, 8, 10]);
    expect(l.size).toBe(12);
    expect(l.payload).toBe(8);
  });

  it('shrinks when sorted or packed', () => {
    expect(layoutStruct(sortByAlignment(sensor)).size).toBe(8);
    expect(layoutStruct(sensor, true).size).toBe(8);
  });

  it('adds tail padding', () => {
    const l = layoutStruct([
      { name: 'a', type: 'uint32_t' },
      { name: 'b', type: 'uint8_t' },
    ]);
    expect(l.size).toBe(8);
    expect(l.tailPad).toBe(3);
  });
});

describe('memory', () => {
  it('fills cells little endian', () => {
    const cells = memoryCells(0x100, 6, [
      { name: 'v', address: 0x100, size: 2, values: [0x0102, 0x0304] },
    ]);
    expect(cells.map((c) => c.value)).toEqual([0x02, 0x01, 0x04, 0x03, null, null]);
    expect(cells[3]!.part).toBe(3);
  });

  it('adds up sections', () => {
    const d: Declaration[] = [
      { id: 'a', code: '', section: '.data', flash: 4, ram: 4, why: '' },
      { id: 'b', code: '', section: '.bss', flash: 0, ram: 100, why: '' },
      { id: 'c', code: '', section: '.rodata', flash: 20, ram: 0, why: '' },
    ];
    const t = sectionTotals(d);
    expect(t.flash).toBe(24);
    expect(t.ram).toBe(104);
    expect(t['.bss']).toBe(100);
  });
});
