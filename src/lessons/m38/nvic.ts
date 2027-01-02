/**
 * Lesson 38.6: interrupts competing for the core. A small scheduler of the
 * NVIC rules (lower number wins, only a strictly more urgent interrupt
 * preempts, equal priorities wait in line) and the classic race on a shared
 * counter.
 */

export interface Irq {
  id: string;
  name: string;
  priority: number;
  /** Arrival times, microseconds. */
  arrivals: readonly number[];
  /** Time the handler takes, microseconds. */
  duration: number;
  /** Deadline after arrival; missing it loses data (a byte, an edge). */
  deadline?: number;
}

export interface Segment {
  who: string; // irq id or 'main'
  start: number;
  end: number;
  depth: number;
}

export interface IrqOutcome {
  id: string;
  arrival: number;
  start: number;
  end: number;
  latency: number;
  missed: boolean;
}

export interface Schedule {
  segments: Segment[];
  outcomes: IrqOutcome[];
  end: number;
}

interface Job {
  irq: Irq;
  arrival: number;
  remaining: number;
  start?: number;
}

/** Event-driven simulation with 0,1 µs resolution. */
export function schedule(irqs: readonly Irq[], horizon: number): Schedule {
  const dt = 0.1;
  const pending: Job[] = [];
  const stack: Job[] = [];
  const outcomes: IrqOutcome[] = [];
  const segments: Segment[] = [];
  const arrivals = irqs
    .flatMap((irq) => irq.arrivals.map((t) => ({ irq, t })))
    .sort((a, b) => a.t - b.t);
  let next = 0;
  let cur = 'main';
  let curDepth = 0;
  let segStart = 0;
  const steps = Math.round(horizon / dt);
  for (let k = 0; k <= steps; k++) {
    const t = +(k * dt).toFixed(4);
    while (next < arrivals.length && arrivals[next]!.t <= t + 1e-9) {
      const a = arrivals[next++]!;
      pending.push({ irq: a.irq, arrival: a.t, remaining: a.irq.duration });
    }
    // Preemption: the most urgent pending job, if strictly more urgent than the running one.
    pending.sort((a, b) => a.irq.priority - b.irq.priority || a.arrival - b.arrival);
    const top = stack[stack.length - 1];
    const cand = pending[0];
    if (cand && (!top || cand.irq.priority < top.irq.priority)) {
      pending.shift();
      cand.start = t;
      stack.push(cand);
    }
    const running = stack[stack.length - 1];
    const who = running ? running.irq.id : 'main';
    if (who !== cur || stack.length !== curDepth) {
      if (t > segStart) segments.push({ who: cur, start: segStart, end: t, depth: curDepth });
      cur = who;
      curDepth = stack.length;
      segStart = t;
    }
    if (k === steps) break;
    if (running) {
      running.remaining -= dt;
      if (running.remaining <= 1e-9) {
        stack.pop();
        const end = +(t + dt).toFixed(4);
        const latency = +(running.start! - running.arrival).toFixed(4);
        outcomes.push({
          id: running.irq.id,
          arrival: running.arrival,
          start: running.start!,
          end,
          latency,
          missed: running.irq.deadline !== undefined && latency > running.irq.deadline,
        });
      }
    }
  }
  segments.push({ who: cur, start: segStart, end: horizon, depth: curDepth });
  for (const j of [...stack, ...pending])
    outcomes.push({
      id: j.irq.id,
      arrival: j.arrival,
      start: j.start ?? NaN,
      end: NaN,
      latency: NaN,
      missed: true,
    });
  return { segments: segments.filter((s) => s.end - s.start > 1e-9), outcomes, end: horizon };
}

/** A timer, the serial port and a button, the scenario of the lesson. */
export function scenario(
  prio: { timer: number; uart: number; botao: number },
  longTimer: boolean,
): Irq[] {
  return [
    {
      id: 'timer',
      name: 'Timer (a cada 1 ms)',
      priority: prio.timer,
      arrivals: [5],
      duration: longTimer ? 120 : 20,
    },
    {
      id: 'uart',
      name: 'Serial (chegou um byte)',
      priority: prio.uart,
      arrivals: [15, 102, 189],
      duration: 4,
      // At 115.200 bit/s a new byte lands every 86,8 µs: read it before that or it is overwritten.
      deadline: 86.8,
    },
    { id: 'botao', name: 'Botão (borda)', priority: prio.botao, arrivals: [30], duration: 10 },
  ];
}

export type RacePoint = 0 | 1 | 2 | 3;

export const RACE_MAIN = ['LDR  r0, [contador]', 'ADDS r0, r0, #1', 'STR  r0, [contador]'] as const;

export interface RaceStep {
  who: 'main' | 'isr';
  text: string;
  memory: number;
  r0: number | null;
}

/**
 * main does contador++ (load, add, store) while an interrupt, arriving
 * before instruction `at` (3 = after the store), also increments it.
 */
export function race(
  at: RacePoint,
  critical: boolean,
  start = 10,
): { steps: RaceStep[]; final: number } {
  let mem = start;
  let r0: number | null = null;
  const steps: RaceStep[] = [];
  const isr = () => {
    mem += 1;
    steps.push({ who: 'isr', text: 'ISR: contador++ (lê, soma e grava)', memory: mem, r0 });
  };
  const fireAt = critical ? 3 : at;
  if (critical) steps.push({ who: 'main', text: '__disable_irq();', memory: mem, r0 });
  for (let i = 0; i < 3; i++) {
    if (fireAt === i) isr();
    if (i === 0) r0 = mem;
    if (i === 1) r0 = r0! + 1;
    if (i === 2) mem = r0!;
    steps.push({ who: 'main', text: RACE_MAIN[i]!, memory: mem, r0 });
  }
  if (critical) steps.push({ who: 'main', text: '__enable_irq();', memory: mem, r0 });
  if (fireAt === 3) isr();
  return { steps, final: mem };
}
