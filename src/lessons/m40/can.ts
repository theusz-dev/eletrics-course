/**
 * Lesson 40.5: CAN bit timing and the error counters that take a broken node
 * off the bus.
 */

export interface BitTiming {
  fclk: number;
  prescaler: number;
  /** Time segment 1 in time quanta (propagation + phase 1). */
  seg1: number;
  /** Time segment 2 in time quanta. */
  seg2: number;
}

export interface BitTimingResult {
  tq: number;
  quanta: number;
  bitrate: number;
  samplePoint: number;
}

export function bitTiming(b: BitTiming): BitTimingResult {
  const tq = b.prescaler / b.fclk;
  const quanta = 1 + b.seg1 + b.seg2; // sync segment is always one quantum
  return { tq, quanta, bitrate: 1 / (tq * quanta), samplePoint: (1 + b.seg1) / quanta };
}

/** Two nodes agree when the bit rates match within about 0,5 % and the sample points are close. */
export function compatible(
  a: BitTimingResult,
  b: BitTimingResult,
): { ok: boolean; rateErrorPct: number; spGapPct: number } {
  const rateErrorPct = ((b.bitrate - a.bitrate) / a.bitrate) * 100;
  const spGapPct = Math.abs(a.samplePoint - b.samplePoint) * 100;
  return { ok: Math.abs(rateErrorPct) <= 0.5 && spGapPct <= 10, rateErrorPct, spGapPct };
}

export type NodeState = 'ativo' | 'passivo' | 'bus-off';

export function nodeState(tec: number): NodeState {
  if (tec >= 256) return 'bus-off';
  if (tec >= 128) return 'passivo';
  return 'ativo';
}

/** Transmit error counter: +8 for each failed transmission, −1 for each success. */
export function sendFrames(
  tec: number,
  results: readonly boolean[],
): { tec: number; history: number[]; state: NodeState } {
  let t = tec;
  const history: number[] = [];
  for (const ok of results) {
    if (nodeState(t) === 'bus-off') break;
    t = ok ? Math.max(0, t - 1) : t + 8;
    history.push(t);
  }
  return { tec: t, history, state: nodeState(t) };
}
