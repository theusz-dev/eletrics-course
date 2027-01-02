/**
 * Logic analyzer model shared by the embedded systems track: digital
 * traces sampled at a fixed rate, generators for UART, I2C and SPI
 * traffic, and decoders that read the traces the way a receiver (or an
 * analyzer's protocol decoder) would.
 */

export type Level = 0 | 1;

export interface Trace {
  name: string;
  samples: Level[];
}

export type AnnotationKind = 'dado' | 'controle' | 'erro';

export interface Annotation {
  channel: number;
  start: number;
  end: number;
  label: string;
  kind: AnnotationKind;
}

export interface Capture {
  traces: Trace[];
  annotations: Annotation[];
  /** Seconds per sample. */
  dt: number;
}

export const hex2 = (n: number) => '0x' + (n & 0xff).toString(16).toUpperCase().padStart(2, '0');

function push(arr: Level[], level: Level, n: number) {
  for (let i = 0; i < n; i++) arr.push(level);
}

/* ------------------------------------------------------------------ UART */

export type Parity = 'nenhuma' | 'par' | 'impar';

export interface UartOptions {
  /** Samples per bit at the transmitter. */
  spb: number;
  parity?: Parity;
  stopBits?: 1 | 2;
  idleBefore?: number;
  gap?: number;
}

function parityBit(byte: number, p: Parity): Level {
  let ones = 0;
  for (let i = 0; i < 8; i++) ones += (byte >> i) & 1;
  return (p === 'par' ? ones % 2 : (ones + 1) % 2) as Level;
}

/** Idle high, start bit 0, 8 data bits LSB first, optional parity, stop bits 1. */
export function uartSamples(bytes: readonly number[], o: UartOptions): Level[] {
  const s: Level[] = [];
  const parity = o.parity ?? 'nenhuma';
  push(s, 1, o.idleBefore ?? o.spb * 2);
  for (const b of bytes) {
    push(s, 0, o.spb);
    for (let i = 0; i < 8; i++) push(s, ((b >> i) & 1) as Level, o.spb);
    if (parity !== 'nenhuma') push(s, parityBit(b, parity), o.spb);
    push(s, 1, o.spb * (o.stopBits ?? 1));
    push(s, 1, o.gap ?? 0);
  }
  push(s, 1, o.spb * 2);
  return s;
}

export interface UartByte {
  value: number;
  start: number;
  end: number;
  framingError: boolean;
  parityError: boolean;
}

/**
 * Decode like a UART receiver: wait for a falling edge, then sample each
 * bit at its middle using the receiver's own idea of the bit length.
 */
export function uartDecode(
  samples: readonly Level[],
  spb: number,
  parity: Parity = 'nenhuma',
  channel = 0,
): { bytes: UartByte[]; annotations: Annotation[] } {
  const bytes: UartByte[] = [];
  const annotations: Annotation[] = [];
  const at = (x: number) => samples[Math.min(samples.length - 1, Math.max(0, Math.round(x)))] ?? 1;
  let i = 1;
  const bitsAfterStart = 8 + (parity === 'nenhuma' ? 0 : 1) + 1;
  while (i < samples.length) {
    if (samples[i - 1] === 1 && samples[i] === 0) {
      const start = i;
      if (at(start + spb / 2) !== 0) {
        i++;
        continue; // glitch, not a start bit
      }
      let value = 0;
      for (let b = 0; b < 8; b++) value |= at(start + spb * (1.5 + b)) << b;
      let parityError = false;
      let k = 9;
      if (parity !== 'nenhuma') {
        parityError = at(start + spb * (k + 0.5)) !== parityBit(value, parity);
        k++;
      }
      const framingError = at(start + spb * (k + 0.5)) !== 1;
      const end = Math.round(start + spb * bitsAfterStart + spb);
      bytes.push({ value, start, end, framingError, parityError });
      const printable = value >= 32 && value < 127 ? ` '${String.fromCharCode(value)}'` : '';
      annotations.push({
        channel,
        start,
        end,
        label: framingError
          ? `${hex2(value)} erro de quadro`
          : parityError
            ? `${hex2(value)} paridade`
            : `${hex2(value)}${printable}`,
        kind: framingError || parityError ? 'erro' : 'dado',
      });
      // A receiver waits for the stop bit, then looks for the next falling edge.
      i = Math.max(i + 1, Math.round(start + spb * (k + 0.5)));
      if (framingError) while (i < samples.length && samples[i] === 0) i++;
    }
    i++;
  }
  return { bytes, annotations };
}

/* ------------------------------------------------------------------ I2C */

export type I2cPiece =
  | { kind: 'start' }
  | { kind: 'stop' }
  | { kind: 'byte'; value: number; ack: boolean; label?: string };

/** Four samples per bit quarter: SCL low-low-high-high. */
export const I2C_Q = 2;

export function i2cSamples(pieces: readonly I2cPiece[]): {
  scl: Level[];
  sda: Level[];
  annotations: Annotation[];
} {
  const scl: Level[] = [];
  const sda: Level[] = [];
  const annotations: Annotation[] = [];
  const q = I2C_Q;
  const both = (c: Level, d: Level, n: number) => {
    push(scl, c, n);
    push(sda, d, n);
  };
  both(1, 1, q * 4);
  for (const p of pieces) {
    if (p.kind === 'start') {
      const s = sda.length;
      // SDA falls while SCL is high (also works as a repeated start).
      const lastSda = sda[sda.length - 1] ?? 1;
      both(0, lastSda, q);
      both(0, 1, q);
      both(1, 1, q);
      both(1, 0, q);
      both(0, 0, q);
      annotations.push({ channel: 1, start: s, end: sda.length, label: 'S', kind: 'controle' });
    } else if (p.kind === 'stop') {
      const s = sda.length;
      both(0, 0, q);
      both(1, 0, q);
      both(1, 1, q * 2);
      annotations.push({ channel: 1, start: s, end: sda.length, label: 'P', kind: 'controle' });
    } else {
      const s = sda.length;
      for (let b = 7; b >= 0; b--) {
        const d = ((p.value >> b) & 1) as Level;
        both(0, d, q * 2);
        both(1, d, q * 2);
      }
      const a = sda.length;
      const ackLevel: Level = p.ack ? 0 : 1;
      both(0, ackLevel, q * 2);
      both(1, ackLevel, q * 2);
      annotations.push({
        channel: 1,
        start: s,
        end: a,
        label: p.label ?? hex2(p.value),
        kind: 'dado',
      });
      annotations.push({
        channel: 1,
        start: a,
        end: sda.length,
        label: p.ack ? 'ACK' : 'NACK',
        kind: p.ack ? 'controle' : 'erro',
      });
    }
  }
  both(1, 1, q * 4);
  return { scl, sda, annotations };
}

/** Builds the pieces for the usual "write register address, read N bytes" transaction. */
export function i2cReadRegister(
  addr7: number,
  reg: number,
  data: readonly number[],
  present = true,
): I2cPiece[] {
  const w = (addr7 << 1) | 0;
  const r = (addr7 << 1) | 1;
  if (!present)
    return [
      { kind: 'start' },
      { kind: 'byte', value: w, ack: false, label: `${hex2(addr7)} escrita` },
      { kind: 'stop' },
    ];
  return [
    { kind: 'start' },
    { kind: 'byte', value: w, ack: true, label: `${hex2(addr7)} escrita` },
    { kind: 'byte', value: reg, ack: true, label: `reg ${hex2(reg)}` },
    { kind: 'start' },
    { kind: 'byte', value: r, ack: true, label: `${hex2(addr7)} leitura` },
    ...data.map((d, i) => ({ kind: 'byte' as const, value: d, ack: i < data.length - 1 })),
    { kind: 'stop' },
  ];
}

/* ------------------------------------------------------------------ SPI */

export type SpiMode = 0 | 1 | 2 | 3;

export const SPI_HALF = 3;

/**
 * One transfer with CS low for the whole exchange. `mode` is how the device
 * drives and samples. Data MSB first.
 */
export function spiSamples(
  mosi: readonly number[],
  miso: readonly number[],
  mode: SpiMode,
): { cs: Level[]; sck: Level[]; mosi: Level[]; miso: Level[] } {
  const cpol = (mode >> 1) as Level;
  const cpha = mode & 1;
  const h = SPI_HALF;
  const cs: Level[] = [];
  const sck: Level[] = [];
  const mo: Level[] = [];
  const mi: Level[] = [];
  const all = (c: Level, k: Level, a: Level, b: Level, n: number) => {
    push(cs, c, n);
    push(sck, k, n);
    push(mo, a, n);
    push(mi, b, n);
  };
  all(1, cpol, 1, 1, h * 2);
  all(0, cpol, (((mosi[0] ?? 0) >> 7) & 1) as Level, (((miso[0] ?? 0) >> 7) & 1) as Level, h);
  const idle = cpol;
  const active = (1 - cpol) as Level;
  const n = Math.max(mosi.length, miso.length);
  for (let i = 0; i < n; i++) {
    for (let b = 7; b >= 0; b--) {
      const a = (((mosi[i] ?? 0) >> b) & 1) as Level;
      const m = (((miso[i] ?? 0) >> b) & 1) as Level;
      if (cpha === 0) {
        // Data valid before the first edge, sampled on it.
        all(0, idle, a, m, h);
        all(0, active, a, m, h);
      } else {
        // Data changes on the first edge, sampled on the second.
        all(0, active, a, m, h);
        all(0, idle, a, m, h);
      }
    }
  }
  all(0, idle, mo[mo.length - 1]!, mi[mi.length - 1]!, h);
  all(1, idle, 1, 1, h * 2);
  return { cs, sck, mosi: mo, miso: mi };
}

/** Read a line the way a controller in `mode` samples it: on rising or falling SCK edges while CS is low. */
export function spiDecode(
  cs: readonly Level[],
  sck: readonly Level[],
  line: readonly Level[],
  mode: SpiMode,
): number[] {
  const cpol = mode >> 1;
  const cpha = mode & 1;
  // Sampling edge: mode 0 and 3 rising, mode 1 and 2 falling.
  const rising = (cpol ^ cpha) === 0;
  const bits: Level[] = [];
  for (let i = 1; i < sck.length; i++) {
    if (cs[i] !== 0) continue;
    const edge = rising ? sck[i - 1] === 0 && sck[i] === 1 : sck[i - 1] === 1 && sck[i] === 0;
    if (edge) bits.push(line[i]!);
  }
  const out: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b]!;
    out.push(v);
  }
  return out;
}

/** Downsample a capture to a slower analyzer: keeps every k-th sample, as a cheap analyzer would. */
export function resample(samples: readonly Level[], k: number, phase = 0): Level[] {
  const out: Level[] = [];
  for (let i = phase; i < samples.length; i += k)
    for (let j = 0; j < k && out.length < samples.length; j++) out.push(samples[i]!);
  return out.slice(0, samples.length);
}
