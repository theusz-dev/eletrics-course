/**
 * Lesson 34.2: multiplexing a seven-segment display. The segment lines are
 * shared and only one digit is on at a time, so each digit shines for 1/N
 * of the time. The eye averages the light when every digit comes back fast
 * enough. Limits are typical of small LED displays.
 */

/** Segment lines a..g plus the decimal point. */
export const SEGMENT_LINES = 8;

/** Pins without multiplexing: every segment of every digit on its own pin. */
export const pinsDirect = (digits: number) => SEGMENT_LINES * digits;

/** Pins with multiplexing: the shared segment lines plus one common per digit. */
export const pinsMultiplexed = (digits: number) => SEGMENT_LINES + digits;

/** Average current of one segment (A): it is on 1/N of the time. */
export const averageCurrent = (peak: number, digits: number) => peak / digits;

/** Current in the common of a digit showing "8." (A): every segment on at once. */
export const commonCurrent = (peak: number) => SEGMENT_LINES * peak;

/** Below this, the display flickers to most people (Hz, typical). */
export const FLICKER_FREE_HZ = 60;
/** Below this, the digits visibly blink one after the other. */
export const BLINK_HZ = 25;
/** Typical continuous current of a display segment (A). */
export const SEGMENT_CONTINUOUS = 0.02;
/** Above this peak, a typical segment is past its pulse rating (A). */
export const SEGMENT_PEAK_MAX = 0.06;
/** A microcontroller pin delivers about this much (A), typical. */
export const PIN_MAX = 0.02;

export type Flicker = 'pisca' | 'cintila' | 'estavel';

export function flicker(refreshHz: number): Flicker {
  if (refreshHz < BLINK_HZ) return 'pisca';
  if (refreshHz < FLICKER_FREE_HZ) return 'cintila';
  return 'estavel';
}

/** Time each digit stays on in one round (s). */
export const digitOnTime = (refreshHz: number, digits: number) => 1 / (refreshHz * digits);
