/**
 * Lesson 44.3: binary frames from a cold-room sensor, decoded the way
 * Python's `struct` module does it, with CRC-16/MODBUS. Pure; tested in
 * m44.test.ts.
 *
 * Frame: 0xAA | length | payload (length bytes) | CRC low | CRC high.
 * The CRC covers length and payload. Payload `<BhHI`: sequence (uint8),
 * temperature in hundredths of °C (int16), humidity in tenths of % (uint16),
 * time since boot in ms (uint32), little endian.
 */

export const INICIO = 0xaa;

const SIZES: Record<string, { size: number; align: number }> = {
  x: { size: 1, align: 1 },
  b: { size: 1, align: 1 },
  B: { size: 1, align: 1 },
  h: { size: 2, align: 2 },
  H: { size: 2, align: 2 },
  i: { size: 4, align: 4 },
  I: { size: 4, align: 4 },
  f: { size: 4, align: 4 },
};

function parse(fmt: string): { endian: 'little' | 'big'; native: boolean; codes: string[] } {
  let rest = fmt;
  let endian: 'little' | 'big' = 'little';
  let native = true;
  const first = rest[0];
  if (first && '<>!=@'.includes(first)) {
    rest = rest.slice(1);
    if (first === '>' || first === '!') endian = 'big';
    native = first === '@';
  }
  const codes: string[] = [];
  for (const m of rest.matchAll(/(\d*)(.)/g)) {
    const n = m[1] ? Number(m[1]) : 1;
    const c = m[2]!;
    if (!SIZES[c]) throw new StructError(`bad char in struct format: '${c}'`);
    for (let k = 0; k < n; k++) codes.push(c);
  }
  return { endian, native, codes };
}

export class StructError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = 'struct.error';
  }
}

/** Offsets of each field; native mode ('@' or no prefix) aligns like C on x86 and ARM. */
function layout(fmt: string) {
  const { endian, native, codes } = parse(fmt);
  let off = 0;
  const fields: { code: string; offset: number }[] = [];
  for (const c of codes) {
    const { size, align } = SIZES[c]!;
    if (native && off % align) off += align - (off % align);
    fields.push({ code: c, offset: off });
    off += size;
  }
  return { endian, fields, size: off };
}

/** `struct.calcsize(fmt)`. */
export function calcsize(fmt: string): number {
  return layout(fmt).size;
}

/** `struct.unpack(fmt, data)`: throws StructError with Python's message. */
export function unpack(fmt: string, data: readonly number[]): number[] {
  const { endian, fields, size } = layout(fmt);
  if (data.length !== size) throw new StructError(`unpack requires a buffer of ${size} bytes`);
  const view = new DataView(Uint8Array.from(data).buffer);
  const le = endian === 'little';
  const out: number[] = [];
  for (const { code, offset } of fields) {
    switch (code) {
      case 'x':
        break;
      case 'b':
        out.push(view.getInt8(offset));
        break;
      case 'B':
        out.push(view.getUint8(offset));
        break;
      case 'h':
        out.push(view.getInt16(offset, le));
        break;
      case 'H':
        out.push(view.getUint16(offset, le));
        break;
      case 'i':
        out.push(view.getInt32(offset, le));
        break;
      case 'I':
        out.push(view.getUint32(offset, le));
        break;
      case 'f':
        out.push(view.getFloat32(offset, le));
        break;
    }
  }
  return out;
}

/** `struct.pack(fmt, *values)` for integer codes, little or big endian, no padding. */
export function pack(fmt: string, values: readonly number[]): number[] {
  const { endian, fields, size } = layout(fmt);
  const buf = new DataView(new ArrayBuffer(size));
  const le = endian === 'little';
  let k = 0;
  for (const { code, offset } of fields) {
    if (code === 'x') continue;
    const v = values[k++]!;
    if (code === 'b') buf.setInt8(offset, v);
    else if (code === 'B') buf.setUint8(offset, v);
    else if (code === 'h') buf.setInt16(offset, v, le);
    else if (code === 'H') buf.setUint16(offset, v, le);
    else if (code === 'i') buf.setInt32(offset, v, le);
    else if (code === 'I') buf.setUint32(offset, v, le);
    else buf.setFloat32(offset, v, le);
  }
  return [...new Uint8Array(buf.buffer)];
}

/** CRC-16/MODBUS: poly 0xA001 (reflected 0x8005), init 0xFFFF. */
export function crc16Modbus(data: readonly number[]): number {
  let crc = 0xffff;
  for (const b of data) {
    crc ^= b & 0xff;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xa001 : crc >>> 1;
  }
  return crc;
}

export const FORMATO_CERTO = '<BhHI';

export interface Leitura {
  seq: number;
  temperatura: number; // hundredths of °C
  umidade: number; // tenths of %
  tempo: number; // ms
}

/** Builds a frame the way the sensor firmware does. */
export function montarQuadro(l: Leitura): number[] {
  const payload = pack(FORMATO_CERTO, [l.seq, l.temperatura, l.umidade, l.tempo]);
  const corpo = [payload.length, ...payload];
  const crc = crc16Modbus(corpo);
  return [INICIO, ...corpo, crc & 0xff, crc >> 8];
}

/** Eight frames from a cold room at about −18 °C; the sixth has one bit flipped by noise. */
export const LEITURAS: Leitura[] = [
  { seq: 41, temperatura: -1812, umidade: 734, tempo: 600_000 },
  { seq: 42, temperatura: -1797, umidade: 736, tempo: 660_000 },
  { seq: 43, temperatura: -1775, umidade: 741, tempo: 720_000 },
  { seq: 44, temperatura: -1620, umidade: 768, tempo: 780_000 },
  { seq: 45, temperatura: -1388, umidade: 802, tempo: 840_000 },
  { seq: 46, temperatura: -1205, umidade: 815, tempo: 900_000 },
  { seq: 47, temperatura: -1342, umidade: 790, tempo: 960_000 },
  { seq: 48, temperatura: -1560, umidade: 761, tempo: 1_020_000 },
];

/** Index of the frame that arrives corrupted, and the byte and bit that flipped. */
export const CORROMPIDO = { quadro: 5, byte: 4, bit: 3 };

export const QUADROS: number[][] = LEITURAS.map((l, i) => {
  const q = montarQuadro(l);
  if (i === CORROMPIDO.quadro) q[CORROMPIDO.byte]! ^= 1 << CORROMPIDO.bit;
  return q;
});

export interface Decodificado {
  bytes: number[];
  crcOk: boolean;
  crcRecebido: number;
  crcCalculado: number;
  valores?: number[];
  erro?: string;
}

/** What the student's script does with one frame and one format string. */
export function decodificar(
  quadro: readonly number[],
  fmt: string,
  conferirCrc: boolean,
): Decodificado {
  const n = quadro[1]!;
  const corpo = quadro.slice(1, 2 + n);
  const crcRecebido = quadro[2 + n]! | (quadro[3 + n]! << 8);
  const crcCalculado = crc16Modbus(corpo);
  const crcOk = crcRecebido === crcCalculado;
  const base = { bytes: [...quadro], crcOk, crcRecebido, crcCalculado };
  if (conferirCrc && !crcOk) return base;
  try {
    return { ...base, valores: unpack(fmt, quadro.slice(2, 2 + n)) };
  } catch (e) {
    return { ...base, erro: `${(e as Error).name}: ${(e as Error).message}` };
  }
}

export const FORMATOS: { fmt: string; nota: string }[] = [
  { fmt: '<BhHI', nota: 'little endian, temperatura com sinal' },
  { fmt: '>BhHI', nota: 'big endian' },
  { fmt: '<BHHI', nota: 'temperatura sem sinal' },
  { fmt: 'BhHI', nota: 'sem prefixo: alinhamento nativo' },
];

export const hex2 = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
