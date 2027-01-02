/**
 * Lesson 40.2: a UART frame on the logic analyzer, with the receiver's clock
 * a few per cent off, and the RS-485 driver released too early.
 */
import { uartDecode, uartSamples, type Capture, type Parity } from '../embarcados/logica';

export const SPB = 16;
export const BAUD = 115_200;

export interface UartScenario {
  capture: Capture;
  sent: string;
  received: string;
  errors: number;
  ok: boolean;
}

/**
 * `rxErrorPct` is how much the receiver's bit time differs from the
 * transmitter's (positive: receiver clock slower, so it thinks bits are longer).
 */
export function uartScenario(
  text: string,
  rxErrorPct: number,
  parity: Parity,
  cutLastStop = false,
): UartScenario {
  const bytes = [...text].map((c) => c.charCodeAt(0) & 0xff);
  let samples = uartSamples(bytes, { spb: SPB, parity, gap: 4 });
  if (cutLastStop) {
    // RS-485: the direction pin went back to receive before the last stop bit
    // left the wire. Without a driver the line floats; the receiver reads a low stop bit.
    const lastStop = samples.length - 2 * SPB - 4 - SPB;
    samples = samples.map((v, i) => (i >= lastStop && i < lastStop + SPB ? 0 : v));
  }
  const rxSpb = SPB * (1 + rxErrorPct / 100);
  const d = uartDecode(samples, rxSpb, parity);
  const received = d.bytes
    .map((b) => (b.value >= 32 && b.value < 127 ? String.fromCharCode(b.value) : '·'))
    .join('');
  const errors = d.bytes.filter((b) => b.framingError || b.parityError).length;
  return {
    capture: {
      traces: [{ name: 'TX', samples }],
      annotations: d.annotations,
      dt: 1 / (BAUD * SPB),
    },
    sent: text,
    received,
    errors,
    ok: received === text && errors === 0,
  };
}

/** Worst-case timing error at the middle of the last bit, as a fraction of a bit. */
export function driftAtLastBit(errorPct: number, bitsAfterStart = 9): number {
  return (Math.abs(errorPct) / 100) * (bitsAfterStart + 0.5);
}
