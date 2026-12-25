/*
 * Lesson 29.8: Modbus RTU frames between the PLC (client) and an inverter
 * (server) on RS-485. The CRC is the real Modbus CRC-16; the register map is
 * a generic one made for the course (every manufacturer has its own, in the
 * manual). Pure.
 */

export function crc16(bytes: readonly number[]): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xa001 : crc >>> 1;
  }
  return crc;
}

/** Appends the CRC, low byte first, as Modbus RTU sends it. */
export function withCrc(bytes: readonly number[]): number[] {
  const crc = crc16(bytes);
  return [...bytes, crc & 0xff, crc >>> 8];
}

export function crcOk(frame: readonly number[]): boolean {
  if (frame.length < 4) return false;
  const body = frame.slice(0, -2);
  const crc = crc16(body);
  return frame[frame.length - 2] === (crc & 0xff) && frame[frame.length - 1] === crc >>> 8;
}

export const hex = (bytes: readonly number[]) =>
  bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');

export type FunctionCode = 3 | 6;

export interface Request {
  address: number;
  fn: FunctionCode;
  register: number;
  /** Fn 03: how many registers. Fn 06: the value to write. */
  value: number;
}

export function requestFrame(r: Request): number[] {
  const v = r.value & 0xffff;
  return withCrc([r.address, r.fn, r.register >> 8, r.register & 0xff, v >> 8, v & 0xff]);
}

/** The course inverter: server address 3. */
export const INVERTER_ADDRESS = 3;

export interface RegisterDef {
  register: number;
  name: string;
  unit?: string;
  /** Raw value × scale = value in the unit. */
  scale: number;
  writable: boolean;
}

export const REGISTERS: RegisterDef[] = [
  { register: 0, name: 'Palavra de comando (1 = gira, 0 = para)', scale: 1, writable: true },
  { register: 1, name: 'Referência de frequência', unit: 'Hz', scale: 0.1, writable: true },
  { register: 2, name: 'Frequência de saída', unit: 'Hz', scale: 0.1, writable: false },
  { register: 3, name: 'Corrente do motor', unit: 'A', scale: 0.1, writable: false },
  { register: 4, name: 'Código da última falha (0 = nenhuma)', scale: 1, writable: false },
];

export type Registers = number[];

export const initialRegisters = (): Registers => [1, 450, 450, 23, 0];

export type Reply =
  | { kind: 'nenhuma'; reason: 'endereco' | 'crc' }
  | { kind: 'excecao'; frame: number[]; code: 1 | 2 | 3; text: string }
  | { kind: 'ok'; frame: number[]; registers: Registers; values?: number[] };

const exception = (address: number, fn: number, code: 1 | 2 | 3, text: string): Reply => ({
  kind: 'excecao',
  frame: withCrc([address, fn | 0x80, code]),
  code,
  text,
});

/**
 * What the inverter does with a frame. `regs` is not changed; the reply
 * carries the new register values. A running inverter follows the reference.
 */
export function serve(frame: readonly number[], regs: Registers): Reply {
  if (!crcOk(frame)) return { kind: 'nenhuma', reason: 'crc' };
  const [address, fn, rh, rl, vh, vl] = frame as number[];
  if (address !== INVERTER_ADDRESS) return { kind: 'nenhuma', reason: 'endereco' };
  const register = (rh! << 8) | rl!;
  const value = (vh! << 8) | vl!;
  if (fn === 3) {
    if (value < 1 || value > 5)
      return exception(address, fn, 3, 'Quantidade de registradores inválida.');
    if (register + value > REGISTERS.length)
      return exception(address, fn, 2, 'Endereço de registrador que não existe neste inversor.');
    const values = regs.slice(register, register + value);
    const data = values.flatMap((v) => [(v >> 8) & 0xff, v & 0xff]);
    return {
      kind: 'ok',
      frame: withCrc([address, fn, data.length, ...data]),
      registers: regs,
      values,
    };
  }
  if (fn === 6) {
    const def = REGISTERS[register];
    if (!def)
      return exception(address, fn, 2, 'Endereço de registrador que não existe neste inversor.');
    if (!def.writable) return exception(address, fn, 2, 'Esse registrador só pode ser lido.');
    if (register === 1 && value > 600)
      return exception(
        address,
        fn,
        3,
        'Valor fora da faixa: a referência vai de 0 a 600 (60,0 Hz).',
      );
    if (register === 0 && value > 1)
      return exception(address, fn, 3, 'A palavra de comando aceita 0 ou 1.');
    const next = [...regs];
    next[register] = value;
    return { kind: 'ok', frame: [...frame], registers: settle(next) };
  }
  return exception(address, fn, 1, 'Função que este inversor não conhece.');
}

/** The drive after its ramp: output frequency and a current that follows the load. */
export function settle(regs: Registers): Registers {
  const out = regs[0] === 1 ? regs[1]! : 0;
  const amps = out === 0 ? 0 : Math.round(8 + (out / 600) * 20);
  return [regs[0]!, regs[1]!, out, amps, regs[4]!];
}

/** Bits on the line for one frame: 11 per byte in RTU (start, 8 data, parity or 2nd stop, stop). */
export function frameTimeMs(bytes: number, baud: number): number {
  return ((bytes * 11) / baud) * 1000;
}
