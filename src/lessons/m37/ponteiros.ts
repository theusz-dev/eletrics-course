/**
 * Lesson 37.4: a pointer walking over an array in RAM. The array and the
 * pointer itself live in the same 16 bytes, little endian, so stepping past
 * the end makes *p read the pointer's own bytes. Pure, tested in m37.test.ts.
 */
import { fromBytes, toBytes } from '../embarcados/bits';
import { memoryCells, type Cell } from '../embarcados/memoria';

export const BASE = 0x20000100;
export const LENGTH = 16;
/** `uint16_t leituras[4]` at BASE, then `p` (4 bytes) right after. */
export const ARRAY_LEN = 4;
export const P_ADDRESS = BASE + 8;

export interface PointerState {
  /** Bytes of the 16-byte window, indexes 0 to 15. */
  bytes: number[];
  /** Element size the pointer steps by: 2 for uint16_t *, 1 for uint8_t *. */
  elem: 1 | 2;
}

export function initial(): PointerState {
  const bytes = Array<number>(LENGTH).fill(0);
  [100, 200, 300, 400].forEach((v, i) => {
    toBytes(v, 2).forEach((b, j) => (bytes[i * 2 + j] = b));
  });
  // p = &leituras[0], followed by 4 free bytes
  toBytes(BASE, 4).forEach((b, j) => (bytes[8 + j] = b));
  for (let i = 12; i < LENGTH; i++) bytes[i] = 0;
  return { bytes, elem: 2 };
}

export function pointerValue(s: PointerState): number {
  return fromBytes(s.bytes.slice(8, 12));
}

function setPointer(s: PointerState, address: number): PointerState {
  const bytes = [...s.bytes];
  toBytes(address, 4).forEach((b, j) => (bytes[8 + j] = b));
  return { ...s, bytes };
}

/** `p += k`: moves k elements, so k × sizeof(*p) bytes. */
export function step(s: PointerState, k: number): PointerState {
  return setPointer(s, pointerValue(s) + k * s.elem);
}

export function reset(s: PointerState): PointerState {
  return setPointer(s, BASE);
}

export function setElem(s: PointerState, elem: 1 | 2): PointerState {
  return { ...s, elem };
}

/** Addresses of the bytes *p covers. */
export function targetAddresses(s: PointerState): number[] {
  const p = pointerValue(s);
  return Array.from({ length: s.elem }, (_, i) => p + i);
}

/** Whether *p is inside the window, inside the array, or out. */
export function where(s: PointerState): 'array' | 'fora-do-vetor' | 'fora' {
  const p = pointerValue(s);
  if (p < BASE || p + s.elem > BASE + LENGTH) return 'fora';
  if (p + s.elem <= BASE + ARRAY_LEN * 2) return 'array';
  return 'fora-do-vetor';
}

/** `*p`, or undefined when it points outside the window shown. */
export function deref(s: PointerState): number | undefined {
  if (where(s) === 'fora') return undefined;
  const i = pointerValue(s) - BASE;
  return fromBytes(s.bytes.slice(i, i + s.elem));
}

/** `*p = value`. */
export function write(s: PointerState, value: number): PointerState {
  if (where(s) === 'fora') return s;
  const i = pointerValue(s) - BASE;
  const bytes = [...s.bytes];
  toBytes(value, s.elem).forEach((b, j) => (bytes[i + j] = b));
  return { ...s, bytes };
}

/** The cells to draw, with owners. */
export function cells(s: PointerState): Cell[] {
  const c = memoryCells(BASE, LENGTH, []);
  return c.map((cell, i) => ({
    ...cell,
    value: s.bytes[i]!,
    owner: i < 8 ? `leituras[${Math.floor(i / 2)}]` : i < 12 ? 'p' : undefined,
  }));
}

/** Array elements as the program sees them now. */
export function arrayValues(s: PointerState): number[] {
  return Array.from({ length: ARRAY_LEN }, (_, i) => fromBytes(s.bytes.slice(i * 2, i * 2 + 2)));
}
