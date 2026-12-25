/*
 * Lesson 29.2: an analog input from the transmitter to the number in the
 * program. A level transmitter (0 to 4 m) sends 4–20 mA or 0–10 V; the input
 * card turns it into counts; the program scales the counts back to metres and
 * watches for a broken wire. Pure.
 */

export type Signal = 'corrente' | 'tensao';

/** Range of the transmitter in the lesson: an elevated tank, 0 to 4 m. */
export const LEVEL_MIN = 0;
export const LEVEL_MAX = 4;

/** Shunt resistor that turns 4–20 mA into 1–5 V on a voltage input. */
export const SHUNT_OHMS = 250;

/**
 * Below 3,6 mA or above 21 mA a 4–20 mA signal is a fault, not a value
 * (the limits of the NAMUR NE 43 recommendation, widely used).
 */
export const FAULT_LOW_MA = 3.6;
export const FAULT_HIGH_MA = 21;

export interface Card {
  id: '12-bits' | '15-bits';
  label: string;
  /** Counts at the top of the range (20 mA or 10 V). */
  full: number;
}

export const CARDS: Card[] = [
  { id: '12-bits', label: '12 bits: 0 a 4.095', full: 4095 },
  { id: '15-bits', label: '15 bits: 0 a 32.767', full: 32767 },
];

export interface Wiring {
  signal: Signal;
  /** Wire between the transmitter and the card. */
  broken: boolean;
}

/** What travels on the wire for a level, in mA (current) or V (voltage). */
export function transmitter(level: number, wiring: Wiring): number {
  if (wiring.broken) return 0;
  const f = (Math.min(Math.max(level, LEVEL_MIN), LEVEL_MAX) - LEVEL_MIN) / (LEVEL_MAX - LEVEL_MIN);
  return wiring.signal === 'corrente' ? 4 + 16 * f : 10 * f;
}

/**
 * Counts the card gives for the signal. The 4–20 mA card spans 0 to 20 mA
 * (so 4 mA is 20 % of the range and a broken wire reads 0); the voltage card,
 * 0 to 10 V.
 */
export function counts(value: number, signal: Signal, card: Card): number {
  const top = signal === 'corrente' ? 20 : 10;
  return Math.round(Math.min(Math.max(value / top, 0), 1) * card.full);
}

export interface Reading {
  /** Metres, as the program computes it. */
  level: number;
  fault: boolean;
}

/** The scaling the program does: counts back to signal, then to metres. */
export function scale(raw: number, signal: Signal, card: Card): Reading {
  if (signal === 'corrente') {
    const ma = (raw / card.full) * 20;
    const fault = ma < FAULT_LOW_MA || ma > FAULT_HIGH_MA;
    const level = LEVEL_MIN + ((ma - 4) / 16) * (LEVEL_MAX - LEVEL_MIN);
    return { level: fault ? Number.NaN : level, fault };
  }
  const volts = (raw / card.full) * 10;
  return { level: LEVEL_MIN + (volts / 10) * (LEVEL_MAX - LEVEL_MIN), fault: false };
}

/** Size of one count in metres (the resolution of the measurement). */
export function resolution(signal: Signal, card: Card): number {
  // With 4–20 mA only 16 of the 20 mA carry the measurement.
  const useful = signal === 'corrente' ? (16 / 20) * card.full : card.full;
  return (LEVEL_MAX - LEVEL_MIN) / useful;
}

/** The whole chain for the widget. */
export function chain(level: number, wiring: Wiring, card: Card) {
  const value = transmitter(level, wiring);
  const raw = counts(value, wiring.signal, card);
  return {
    value,
    shuntVolts: wiring.signal === 'corrente' ? (value / 1000) * SHUNT_OHMS : value,
    raw,
    ...scale(raw, wiring.signal, card),
  };
}
