/**
 * Lesson 37.7: a sensor record as a C struct, laid out by the compiler with
 * padding, and the bytes of each field in memory (little endian).
 */
import { toBytes } from '../embarcados/bits';
import {
  C_TYPES,
  layoutStruct,
  type Cell,
  type Field,
  type StructLayout,
} from '../embarcados/memoria';

export interface SampleField extends Field {
  sample: number;
}

export const SENSOR: SampleField[] = [
  { name: 'ativo', type: 'bool', sample: 1 },
  { name: 'temperatura', type: 'int32_t', sample: -125 },
  { name: 'canal', type: 'uint8_t', sample: 3 },
  { name: 'leitura', type: 'uint16_t', sample: 4000 },
];

export const BASE = 0x20000040;

/** The struct's bytes as cells: field bytes with owners, padding dashed. */
export function structCells(
  fields: readonly SampleField[],
  packed: boolean,
): { layout: StructLayout; cells: Cell[] } {
  const layout = layoutStruct(fields, packed);
  const cells: Cell[] = Array.from({ length: layout.size }, (_, i) => ({
    address: BASE + i,
    value: null,
    padding: true,
  }));
  layout.fields.forEach((f, k) => {
    const size = C_TYPES[f.type].size as 1 | 2 | 4;
    const bytes = toBytes(fields[k]!.sample, size);
    bytes.forEach((b, j) => {
      cells[f.offset + j] = { address: BASE + f.offset + j, value: b, owner: f.name, part: j };
    });
  });
  return { layout, cells };
}

export function move(fields: readonly SampleField[], i: number, d: -1 | 1): SampleField[] {
  const j = i + d;
  if (j < 0 || j >= fields.length) return [...fields];
  const out = [...fields];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

export function declaration(fields: readonly SampleField[], packed: boolean): string {
  const body = fields.map((f) => `    ${f.type} ${f.name};`).join('\n');
  return `typedef struct${packed ? ' __attribute__((packed))' : ''} {\n${body}\n} leitura_t;`;
}
