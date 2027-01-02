/**
 * Lesson 38.7: a 16-bit general-purpose timer. Prescaler and auto-reload set
 * the period, the compare register sets the PWM duty, and input capture
 * measures an outside signal in timer ticks.
 */

export const MAX16 = 65_535;

export interface TimerConfig {
  fclk: number;
  psc: number;
  arr: number;
  ccr: number;
}

export interface TimerResult {
  tick: number;
  freq: number;
  period: number;
  duty: number;
  steps: number;
  bits: number;
  valid: boolean;
  problems: string[];
}

export function timerOutput(c: TimerConfig): TimerResult {
  const problems: string[] = [];
  if (c.psc < 0 || c.psc > MAX16) problems.push('O prescaler é de 16 bits: vai de 0 a 65.535.');
  if (c.arr < 1 || c.arr > MAX16)
    problems.push('O auto-reload é de 16 bits neste timer: vai de 1 a 65.535.');
  const tick = c.fclk / (c.psc + 1);
  const steps = c.arr + 1;
  const freq = tick / steps;
  const duty = Math.min(1, Math.max(0, c.ccr / steps));
  if (c.ccr > c.arr)
    problems.push(
      'CCR maior que ARR: a comparação nunca acontece e a saída fica sempre em nível alto (100 %).',
    );
  return {
    tick,
    freq,
    period: 1 / freq,
    duty,
    steps,
    bits: Math.log2(steps),
    valid: problems.length === 0 || (problems.length === 1 && c.ccr > c.arr),
    problems,
  };
}

/** The smallest prescaler that fits the period in 16 bits: the finest PWM resolution. */
export function bestFor(
  fclk: number,
  target: number,
): { psc: number; arr: number; actual: number; errorPct: number } {
  const total = fclk / target;
  const psc = Math.max(0, Math.ceil(total / (MAX16 + 1)) - 1);
  const arr = Math.max(1, Math.min(MAX16, Math.round(total / (psc + 1)) - 1));
  const actual = fclk / ((psc + 1) * (arr + 1));
  return { psc, arr, actual, errorPct: ((actual - target) / target) * 100 };
}

/** Input capture: ticks counted between two rising edges of a signal. */
export function capture(
  tick: number,
  signalHz: number,
  arr = MAX16,
): { ticks: number; measured: number; overflow: boolean; resolutionPct: number } {
  const exact = tick / signalHz;
  const ticks = Math.round(exact);
  const overflow = exact > arr + 1;
  return {
    ticks,
    measured: ticks > 0 ? tick / ticks : 0,
    overflow,
    resolutionPct: ticks > 0 ? 100 / ticks : 100,
  };
}

/** Points of a PWM wave for an SVG path: `cycles` periods, normalized 0 to 1. */
export function pwmPath(duty: number, cycles: number, width: number, height: number): string {
  const w = width / cycles;
  const hi = 4;
  const lo = height - 4;
  let d = `M0 ${lo}`;
  for (let i = 0; i < cycles; i++) {
    const x0 = i * w;
    const x1 = x0 + duty * w;
    if (duty <= 0) {
      d += ` L${x0 + w} ${lo}`;
    } else if (duty >= 1) {
      d += ` L${x0} ${hi} L${x0 + w} ${hi}`;
    } else {
      d += ` L${x0} ${hi} L${x1} ${hi} L${x1} ${lo} L${x0 + w} ${lo}`;
    }
  }
  return d;
}
