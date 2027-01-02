/**
 * Integer arithmetic as a microcontroller does it, shared by the embedded
 * systems track (M37 to M53): fixed-width wraparound, two's complement, bit
 * masks and fields, and the hexadecimal and binary views of a register.
 * Pure functions on plain numbers and bigints, unit-tested in bits.test.ts.
 */

export type Width = 8 | 16 | 32;

export interface IntType {
  /** C name, as in `stdint.h`. */
  name: string;
  bits: Width;
  signed: boolean;
}

export const INT_TYPES: readonly IntType[] = [
  { name: 'uint8_t', bits: 8, signed: false },
  { name: 'int8_t', bits: 8, signed: true },
  { name: 'uint16_t', bits: 16, signed: false },
  { name: 'int16_t', bits: 16, signed: true },
  { name: 'uint32_t', bits: 32, signed: false },
  { name: 'int32_t', bits: 32, signed: true },
];

export function intType(name: string): IntType {
  const t = INT_TYPES.find((x) => x.name === name);
  if (!t) throw new Error(`Tipo desconhecido: ${name}`);
  return t;
}

/** Smallest and largest value of a type. */
export function range(t: Pick<IntType, 'bits' | 'signed'>): { min: number; max: number } {
  const span = 2 ** t.bits;
  return t.signed ? { min: -span / 2, max: span / 2 - 1 } : { min: 0, max: span - 1 };
}

/**
 * The value an integer of any size holds once stored in a variable of type
 * `t`: the low `bits` bits, read as unsigned or as two's complement. This is
 * what happens to unsigned types by the rules of C; for signed types C calls
 * the overflow undefined, and this is what the hardware does anyway.
 */
export function wrap(value: number, t: Pick<IntType, 'bits' | 'signed'>): number {
  if (!Number.isFinite(value)) throw new Error('Valor precisa ser finito');
  const span = 2n ** BigInt(t.bits);
  let raw = BigInt(Math.trunc(value)) % span;
  if (raw < 0n) raw += span;
  if (t.signed && raw >= span / 2n) raw -= span;
  return Number(raw);
}

/** True when `value` does not fit in `t` and would wrap. */
export function overflows(value: number, t: Pick<IntType, 'bits' | 'signed'>): boolean {
  const { min, max } = range(t);
  return value < min || value > max;
}

/** The bit pattern of `value` in `bits` bits (two's complement when negative). */
export function pattern(value: number, bits: Width): number {
  return wrap(value, { bits, signed: false });
}

/** `toBinary(5, 8)` → "0000 0101", grouped in nibbles. */
export function toBinary(value: number, bits: Width, group = 4): string {
  const s = pattern(value, bits).toString(2).padStart(bits, '0');
  if (!group) return s;
  const out: string[] = [];
  for (let i = 0; i < s.length; i += group) out.push(s.slice(i, i + group));
  return out.join(' ');
}

/** `toHex(255, 16)` → "0x00FF". */
export function toHex(value: number, bits: Width): string {
  return `0x${pattern(value, bits)
    .toString(16)
    .toUpperCase()
    .padStart(bits / 4, '0')}`;
}

/** Bit `n` of `value` (0 or 1). */
export function bit(value: number, n: number): 0 | 1 {
  return ((pattern(value, 32) >>> n) & 1) as 0 | 1;
}

/** A mask of `width` ones starting at bit `pos`: `fieldMask(4, 2)` → 0b0011_0000. */
export function fieldMask(pos: number, width: number): number {
  if (width <= 0 || pos < 0 || pos + width > 32) throw new Error('Campo fora do registrador');
  return pattern((2 ** width - 1) * 2 ** pos, 32);
}

export type BitOp = 'set' | 'clear' | 'toggle' | 'test' | 'write-field';

export interface BitOpResult {
  /** The C expression that does it. */
  code: string;
  /** Value of the register afterwards (unchanged for `test`). */
  value: number;
  /** Mask used by the operation. */
  mask: number;
  /** For `test`: whether the bit (or field) is set. */
  test?: boolean;
}

/**
 * One read-modify-write on a 32-bit register, the way firmware writes it:
 * `REG |= (1u << n)` and friends. `field` writes `fieldValue` into `width`
 * bits starting at `n`.
 */
export function applyBitOp(
  reg: number,
  op: BitOp,
  n: number,
  {
    width = 1,
    fieldValue = 0,
    name = 'REG',
  }: { width?: number; fieldValue?: number; name?: string } = {},
): BitOpResult {
  const r = pattern(reg, 32);
  const m = fieldMask(n, op === 'write-field' ? width : 1);
  const one = `(1u << ${n})`;
  switch (op) {
    case 'set':
      return { code: `${name} |= ${one};`, value: pattern(r | m, 32), mask: m };
    case 'clear':
      return { code: `${name} &= ~${one};`, value: pattern(r & ~m, 32), mask: m };
    case 'toggle':
      return { code: `${name} ^= ${one};`, value: pattern(r ^ m, 32), mask: m };
    case 'test':
      return { code: `if (${name} & ${one}) { ... }`, value: r, mask: m, test: (r & m) !== 0 };
    case 'write-field': {
      const max = 2 ** width - 1;
      const v = Math.max(0, Math.min(max, Math.trunc(fieldValue)));
      const maskText = `(0x${max.toString(16).toUpperCase()}u << ${n})`;
      return {
        code: `${name} = (${name} & ~${maskText}) | (${v}u << ${n});`,
        value: pattern((r & ~m) | (v * 2 ** n), 32),
        mask: m,
      };
    }
  }
}

/** Value of the field of `width` bits starting at `pos`. */
export function readField(reg: number, pos: number, width: number): number {
  return Math.floor(pattern(reg, 32) / 2 ** pos) % 2 ** width;
}

/** Bytes of a value in memory, lowest address first. */
export function toBytes(
  value: number,
  bytes: 1 | 2 | 4,
  endian: 'little' | 'big' = 'little',
): number[] {
  const p = pattern(value, (bytes * 8) as Width);
  const out: number[] = [];
  for (let i = 0; i < bytes; i++) out.push(Math.floor(p / 256 ** i) % 256);
  return endian === 'little' ? out : out.reverse();
}

/** The inverse of `toBytes`. */
export function fromBytes(list: readonly number[], endian: 'little' | 'big' = 'little'): number {
  const ordered = endian === 'little' ? list : [...list].reverse();
  return ordered.reduce((acc, b, i) => acc + (b & 0xff) * 256 ** i, 0);
}
