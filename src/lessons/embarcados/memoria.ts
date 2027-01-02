/**
 * Memory as firmware sees it, shared by the embedded systems track: a row of
 * bytes with addresses, C struct layout with alignment and padding, and the
 * sections a toolchain puts variables in. Pure, tested in memoria.test.ts.
 */
import { toBytes } from './bits';

/** Sizes and alignments on a 32-bit ARM Cortex-M (AAPCS). */
export const C_TYPES = {
  char: { size: 1, align: 1 },
  uint8_t: { size: 1, align: 1 },
  int8_t: { size: 1, align: 1 },
  bool: { size: 1, align: 1 },
  uint16_t: { size: 2, align: 2 },
  int16_t: { size: 2, align: 2 },
  uint32_t: { size: 4, align: 4 },
  int32_t: { size: 4, align: 4 },
  float: { size: 4, align: 4 },
  ponteiro: { size: 4, align: 4 },
  uint64_t: { size: 8, align: 8 },
  double: { size: 8, align: 8 },
} as const;

export type CType = keyof typeof C_TYPES;

export interface Field {
  name: string;
  type: CType;
  /** Array length (1 for a plain field). */
  count?: number;
}

export interface FieldLayout extends Required<Field> {
  offset: number;
  size: number;
  /** Padding bytes inserted before this field. */
  padBefore: number;
}

export interface StructLayout {
  fields: FieldLayout[];
  /** Padding at the end, so an array of the struct keeps every element aligned. */
  tailPad: number;
  size: number;
  align: number;
  /** Bytes used by the fields themselves. */
  payload: number;
}

const alignUp = (n: number, a: number) => Math.ceil(n / a) * a;

/**
 * The layout a C compiler gives a struct: each field at the next offset that
 * is a multiple of its alignment, and the total rounded up to the largest
 * alignment. `packed` removes all padding, as `__attribute__((packed))`.
 */
export function layoutStruct(fields: readonly Field[], packed = false): StructLayout {
  let offset = 0;
  let align = 1;
  const out: FieldLayout[] = [];
  for (const f of fields) {
    const t = C_TYPES[f.type];
    const count = f.count ?? 1;
    const a = packed ? 1 : t.align;
    const start = alignUp(offset, a);
    out.push({
      name: f.name,
      type: f.type,
      count,
      offset: start,
      size: t.size * count,
      padBefore: start - offset,
    });
    offset = start + t.size * count;
    align = Math.max(align, a);
  }
  const size = alignUp(offset, align);
  return {
    fields: out,
    tailPad: size - offset,
    size,
    align,
    payload: out.reduce((s, f) => s + f.size, 0),
  };
}

/** The same fields sorted from the largest alignment down, the usual fix for padding. */
export function sortByAlignment(fields: readonly Field[]): Field[] {
  return [...fields].sort((a, b) => C_TYPES[b.type].align - C_TYPES[a.type].align);
}

export interface Cell {
  address: number;
  /** Byte value, or null when unknown (uninitialized). */
  value: number | null;
  /** Name of the variable that owns the byte, if any. */
  owner?: string;
  /** Index of the byte inside its variable (0 = lowest address). */
  part?: number;
  padding?: boolean;
}

export interface Variable {
  name: string;
  address: number;
  /** Size of one element in bytes. */
  size: 1 | 2 | 4;
  /** One or more element values. */
  values: readonly (number | null)[];
}

/**
 * A run of memory from `start`, `length` bytes long, filled with the given
 * variables stored little endian, as on ARM.
 */
export function memoryCells(start: number, length: number, vars: readonly Variable[]): Cell[] {
  const cells: Cell[] = Array.from({ length }, (_, i) => ({ address: start + i, value: null }));
  for (const v of vars) {
    v.values.forEach((val, k) => {
      const bytes = val === null ? Array<null>(v.size).fill(null) : toBytes(val, v.size);
      bytes.forEach((b, j) => {
        const i = v.address + k * v.size + j - start;
        if (i < 0 || i >= length) return;
        cells[i] = { address: start + i, value: b, owner: v.name, part: k * v.size + j };
      });
    });
  }
  return cells;
}

/** `0x20000100` written the way the lessons show addresses. */
export function formatAddress(address: number, digits = 8): string {
  return `0x${address.toString(16).toUpperCase().padStart(digits, '0')}`;
}

/** Where a toolchain puts a variable or constant. */
export type Section = '.text' | '.rodata' | '.data' | '.bss' | 'pilha' | 'heap';

export interface Declaration {
  id: string;
  /** The C line, as the student reads it. */
  code: string;
  section: Section;
  /** Bytes in flash (code, constants and the initial values of .data). */
  flash: number;
  /** Bytes in RAM while the program runs (0 for flash-only data). */
  ram: number;
  /** Why it goes there, in one sentence for the student. */
  why: string;
}

/** Totals of a program, as the `size` tool of the toolchain prints them. */
export function sectionTotals(decls: readonly Declaration[]): Record<Section, number> & {
  flash: number;
  ram: number;
} {
  const t = {
    '.text': 0,
    '.rodata': 0,
    '.data': 0,
    '.bss': 0,
    pilha: 0,
    heap: 0,
    flash: 0,
    ram: 0,
  };
  for (const d of decls) {
    t[d.section] += Math.max(d.flash, d.ram);
    t.flash += d.flash;
    t.ram += d.ram;
  }
  return t;
}
