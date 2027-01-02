/**
 * A small fixed-priority preemptive scheduler, in the spirit of FreeRTOS,
 * used by every lesson of module 42. Time advances in 1 ms ticks. Tasks run
 * a list of operations; only `run` consumes CPU time, every other operation
 * is instantaneous and may block the task. Interrupts are instantaneous too:
 * they give semaphores, notify tasks or send to queues at fixed times.
 *
 * Higher number = higher priority, as in FreeRTOS. Priority 0 is the idle task.
 */

export type Op =
  | { k: 'run'; ms: number; label?: string }
  | { k: 'delay'; ms: number }
  | { k: 'delayUntilNext' }
  | { k: 'take'; sem: string; timeout?: number }
  | { k: 'give'; sem: string }
  | { k: 'lock'; mtx: string; timeout?: number }
  | { k: 'unlock'; mtx: string }
  | { k: 'wait'; timeout?: number }
  | { k: 'notify'; task: string }
  | { k: 'send'; q: string; timeout?: number }
  | { k: 'recv'; q: string; timeout?: number }
  | { k: 'read'; v: string }
  | { k: 'write'; v: string };

export interface TaskDef {
  id: string;
  name: string;
  prio: number;
  /** Periodic task: a new job every `period` ms, deadline at the next release. */
  period?: number;
  offset?: number;
  /** Non-periodic tasks loop forever unless `once` is set. */
  once?: boolean;
  program: Op[];
}

export interface IsrDef {
  name: string;
  at: readonly number[];
  does: { k: 'give'; sem: string } | { k: 'notify'; task: string } | { k: 'send'; q: string };
}

export interface SystemDef {
  tasks: TaskDef[];
  isrs?: IsrDef[];
  sems?: Record<string, { initial: number; max: number }>;
  mutexes?: Record<string, { inherit: boolean }>;
  queues?: Record<string, { cap: number }>;
  vars?: Record<string, number>;
  timeSlicing?: boolean;
  duration: number;
}

export type Cell = 'run' | 'ready' | 'blocked' | 'idle';

export interface SimEvent {
  t: number;
  who: string;
  text: string;
  kind: 'info' | 'warn' | 'bad';
}

export interface SimResult {
  cells: Record<string, Cell[]>;
  cpu: string[];
  events: SimEvent[];
  misses: { task: string; release: number }[];
  responses: Record<string, number[]>;
  /** Time from an interrupt to the notified or woken task running. */
  isrLatency: { isr: string; at: number; latency: number }[];
  vars: Record<string, number>;
  /** How many increments were attempted on each shared variable. */
  writes: Record<string, number>;
  drops: Record<string, number>;
  maxQueue: Record<string, number>;
  /** Tasks caught in (or waiting on) a cycle of mutexes at the end: a deadlock. */
  stuck: string[];
  /** Longest stretch each task spent waiting for a mutex, in ms. */
  mutexWait: Record<string, number>;
  utilization: number;
}

type Block =
  | { on: 'delay'; until: number }
  | { on: 'sem'; id: string; until?: number }
  | { on: 'mtx'; id: string; until?: number }
  | { on: 'wait'; until?: number }
  | { on: 'qsend'; id: string; until?: number }
  | { on: 'qrecv'; id: string; until?: number }
  | { on: 'release' }
  | { on: 'done' };

interface T {
  def: TaskDef;
  pc: number;
  left: number;
  eff: number;
  block: Block | null;
  release: number;
  pending: number[];
  missed: boolean;
  notified: number;
  local: Record<string, number>;
  lastRan: number;
  wokenBy?: { isr: string; at: number };
}

export function simulate(sys: SystemDef): SimResult {
  const tasks: T[] = sys.tasks.map((d) => ({
    def: d,
    pc: 0,
    left: -1,
    eff: d.prio,
    block: d.period !== undefined ? { on: 'release' } : null,
    release: 0,
    pending: [],
    missed: false,
    notified: 0,
    local: {},
    lastRan: -1,
  }));
  const byId = new Map(tasks.map((t) => [t.def.id, t]));
  const sems = new Map(
    Object.entries(sys.sems ?? {}).map(([k, v]) => [k, { count: v.initial, max: v.max }]),
  );
  const mtx = new Map(
    Object.entries(sys.mutexes ?? {}).map(([k, v]) => [
      k,
      { owner: null as T | null, inherit: v.inherit },
    ]),
  );
  const queues = new Map(
    Object.entries(sys.queues ?? {}).map(([k, v]) => [k, { cap: v.cap, n: 0 }]),
  );
  const vars: Record<string, number> = { ...(sys.vars ?? {}) };
  const writes: Record<string, number> = {};
  const drops: Record<string, number> = {};
  const maxQueue: Record<string, number> = {};
  for (const k of queues.keys()) {
    drops[k] = 0;
    maxQueue[k] = 0;
  }
  const cells: Record<string, Cell[]> = Object.fromEntries(tasks.map((t) => [t.def.id, []]));
  const cpu: string[] = [];
  const events: SimEvent[] = [];
  const misses: { task: string; release: number }[] = [];
  const responses: Record<string, number[]> = Object.fromEntries(
    tasks.map((t) => [t.def.id, [] as number[]]),
  );
  const isrLatency: { isr: string; at: number; latency: number }[] = [];
  let t = 0;
  let busy = 0;
  const log = (who: string, text: string, kind: SimEvent['kind'] = 'info') =>
    events.push({ t, who, text, kind });

  const ready = (x: T) => x.block === null;

  function wake(x: T, by?: { isr: string; at: number }) {
    x.block = null;
    x.pc++;
    x.left = -1;
    if (by && !x.wokenBy) x.wokenBy = by;
  }

  function waiters(pred: (b: Block) => boolean) {
    return tasks.filter((x) => x.block && pred(x.block)).sort((a, b) => b.eff - a.eff);
  }

  function semGive(id: string, by?: { isr: string; at: number }) {
    const s = sems.get(id)!;
    const w = waiters((b) => b.on === 'sem' && b.id === id)[0];
    if (w) wake(w, by);
    else s.count = Math.min(s.max, s.count + 1);
  }

  function notify(id: string, by?: { isr: string; at: number }) {
    const x = byId.get(id)!;
    if (x.block?.on === 'wait') wake(x, by);
    else {
      x.notified++;
      if (by && !x.wokenBy) x.wokenBy = by;
    }
  }

  function qSend(
    id: string,
    x: T | null,
    timeout: number | undefined,
    by?: { isr: string; at: number },
  ): boolean {
    const q = queues.get(id)!;
    const r = waiters((b) => b.on === 'qrecv' && b.id === id)[0];
    if (r) {
      wake(r, by);
      return true;
    }
    if (q.n < q.cap) {
      q.n++;
      maxQueue[id] = Math.max(maxQueue[id]!, q.n);
      return true;
    }
    if (!x || !timeout) {
      drops[id]!++;
      log(x ? x.def.name : (by?.isr ?? '?'), `fila ${id} cheia: item descartado`, 'warn');
      return true; // the operation completes, item lost
    }
    x.block = { on: 'qsend', id, until: timeout === Infinity ? undefined : t + timeout };
    return false;
  }

  function finishJob(x: T) {
    if (x.def.period !== undefined) {
      responses[x.def.id]!.push(t - x.release);
      const next = x.pending.shift();
      x.pc = 0;
      x.left = -1;
      x.missed = false;
      if (next !== undefined) {
        x.release = next;
        x.block = null;
      } else x.block = { on: 'release' };
    } else if (x.def.once) {
      x.block = { on: 'done' };
    } else {
      x.pc = 0;
      x.left = -1;
    }
  }

  /** Run instantaneous ops until the task needs CPU time or blocks. */
  function stepInstant(x: T): 'cpu' | 'blocked' | 'yield' {
    for (let guard = 0; guard < 64; guard++) {
      if (x.pc >= x.def.program.length) {
        finishJob(x);
        if (!ready(x)) return 'blocked';
        if (x.def.period === undefined && !x.def.once && x.def.program.every((o) => o.k !== 'run'))
          return 'blocked';
        continue;
      }
      const op = x.def.program[x.pc]!;
      switch (op.k) {
        case 'run':
          if (x.left < 0) x.left = op.ms;
          if (x.left === 0) {
            x.pc++;
            x.left = -1;
            continue;
          }
          return 'cpu';
        case 'delay':
          x.block = { on: 'delay', until: t + op.ms };
          return 'blocked';
        case 'delayUntilNext':
          x.pc++;
          continue;
        case 'take': {
          const s = sems.get(op.sem)!;
          if (s.count > 0) {
            s.count--;
            x.pc++;
            continue;
          }
          if (op.timeout === 0) {
            log(x.def.name, `semáforo ${op.sem} indisponível, segue sem ele`, 'warn');
            x.pc++;
            continue;
          }
          x.block = {
            on: 'sem',
            id: op.sem,
            until: op.timeout === undefined ? undefined : t + op.timeout,
          };
          return 'blocked';
        }
        case 'give':
          x.pc++;
          semGive(op.sem);
          return 'yield';
        case 'lock': {
          const m = mtx.get(op.mtx)!;
          if (!m.owner) {
            m.owner = x;
            x.pc++;
            continue;
          }
          if (m.inherit && m.owner.eff < x.eff) {
            log(m.owner.def.name, `herda a prioridade ${x.eff} de ${x.def.name}`, 'info');
            m.owner.eff = x.eff;
          }
          x.block = {
            on: 'mtx',
            id: op.mtx,
            until: op.timeout === undefined ? undefined : t + op.timeout,
          };
          return 'blocked';
        }
        case 'unlock': {
          const m = mtx.get(op.mtx)!;
          x.pc++;
          if (m.owner === x) {
            m.owner = null;
            x.eff = effectiveAfterUnlock(x);
            const w = waiters((b) => b.on === 'mtx' && b.id === op.mtx)[0];
            if (w) {
              m.owner = w;
              wake(w);
            }
          }
          return 'yield';
        }
        case 'wait':
          if (x.notified > 0) {
            x.notified = 0;
            x.pc++;
            continue;
          }
          x.block = { on: 'wait', until: op.timeout === undefined ? undefined : t + op.timeout };
          return 'blocked';
        case 'notify':
          x.pc++;
          notify(op.task);
          return 'yield';
        case 'send': {
          const done = qSend(op.q, x, op.timeout ?? 0);
          if (!done) return 'blocked';
          x.pc++;
          return 'yield';
        }
        case 'recv': {
          const q = queues.get(op.q)!;
          if (q.n > 0) {
            q.n--;
            const s = waiters((b) => b.on === 'qsend' && b.id === op.q)[0];
            if (s) {
              q.n++;
              wake(s);
            }
            x.pc++;
            continue;
          }
          x.block = {
            on: 'qrecv',
            id: op.q,
            until: op.timeout === undefined ? undefined : t + op.timeout,
          };
          return 'blocked';
        }
        case 'read':
          x.local[op.v] = vars[op.v] ?? 0;
          x.pc++;
          continue;
        case 'write':
          vars[op.v] = (x.local[op.v] ?? 0) + 1;
          writes[op.v] = (writes[op.v] ?? 0) + 1;
          x.pc++;
          continue;
      }
    }
    return 'cpu';
  }

  /** Base priority, raised by the waiters of any inheriting mutex still held. */
  function effectiveAfterUnlock(x: T): number {
    let e = x.def.prio;
    for (const [id, m] of mtx) {
      if (m.owner !== x || !m.inherit) continue;
      for (const w of waiters((b) => b.on === 'mtx' && b.id === id)) e = Math.max(e, w.eff);
    }
    return e;
  }

  function pick(prev: T | null): T | null {
    const rs = tasks.filter(ready);
    if (!rs.length) return null;
    const top = Math.max(...rs.map((x) => x.eff));
    const cands = rs.filter((x) => x.eff === top);
    if (!sys.timeSlicing) {
      const keep = lastAtPrio.get(top);
      if (keep && cands.includes(keep)) return keep;
      if (prev && cands.includes(prev)) return prev;
    }
    return cands.sort((a, b) => a.lastRan - b.lastRan)[0]!;
  }

  const mwCur: Record<string, number> = {};
  const mutexWait: Record<string, number> = Object.fromEntries(tasks.map((x) => [x.def.id, 0]));
  let prev: T | null = null;
  const lastAtPrio = new Map<number, T>();
  for (t = 0; t < sys.duration; t++) {
    // Releases
    for (const x of tasks) {
      const p = x.def.period;
      if (p === undefined) continue;
      const off = x.def.offset ?? 0;
      if (t >= off && (t - off) % p === 0) {
        if (x.block?.on === 'release') {
          x.block = null;
          x.release = t;
          x.pc = 0;
          x.left = -1;
        } else x.pending.push(t);
      }
      if (x.block?.on !== 'release' && !x.missed && t >= x.release + p && t > 0) {
        x.missed = true;
        misses.push({ task: x.def.id, release: x.release });
        log(x.def.name, `perdeu o prazo da ativação de ${x.release} ms`, 'bad');
      }
    }
    // Timeouts and delays
    for (const x of tasks) {
      const b = x.block;
      if (!b) continue;
      if (b.on === 'delay' && b.until <= t) wake(x);
      else if ('until' in b && b.until !== undefined && b.until <= t && b.on !== 'delay') {
        log(x.def.name, 'tempo limite esgotado', 'warn');
        x.block = null;
        x.pc++;
        x.left = -1;
      }
    }
    // Interrupts
    for (const i of sys.isrs ?? []) {
      if (!i.at.includes(t)) continue;
      const by = { isr: i.name, at: t };
      if (i.does.k === 'give') semGive(i.does.sem, by);
      else if (i.does.k === 'notify') notify(i.does.task, by);
      else qSend(i.does.q, null, 0, by);
    }
    // Schedule: run instant ops, possibly switching, until someone needs the CPU
    let running: T | null = null;
    for (let guard = 0; guard < 64; guard++) {
      const c = pick(prev);
      if (!c) break;
      const r = stepInstant(c);
      if (r === 'cpu') {
        running = c;
        break;
      }
    }
    for (const x of tasks) {
      const id = x.def.id;
      mwCur[id] = x.block?.on === 'mtx' ? (mwCur[id] ?? 0) + 1 : 0;
      mutexWait[id] = Math.max(mutexWait[id]!, mwCur[id]!);
    }
    for (const x of tasks) {
      const b = x.block;
      cells[x.def.id]!.push(
        x === running
          ? 'run'
          : b === null
            ? 'ready'
            : b.on === 'release' || b.on === 'done' || b.on === 'delay'
              ? 'idle'
              : 'blocked',
      );
    }
    if (running) {
      if (running.wokenBy) {
        isrLatency.push({
          isr: running.wokenBy.isr,
          at: running.wokenBy.at,
          latency: t - running.wokenBy.at,
        });
        running.wokenBy = undefined;
      }
      cpu.push(running.def.id);
      busy++;
      running.left--;
      running.lastRan = t;
      lastAtPrio.set(running.eff, running);
      if (running.left === 0) {
        running.pc++;
        running.left = -1;
        // Finish a job that ends on this op, at the end of this tick.
        if (running.pc >= running.def.program.length) {
          t++;
          finishJob(running);
          t--;
        }
      }
    } else cpu.push('idle');
    prev = running;
  }
  // Deadlock: follow "blocked on a mutex held by" until it loops.
  const stuck = tasks
    .filter((x) => {
      const seen = new Set<T>();
      let cur: T | null = x;
      while (cur && cur.block?.on === 'mtx' && cur.block.until === undefined) {
        if (seen.has(cur)) return true;
        seen.add(cur);
        cur = mtx.get(cur.block.id)!.owner;
      }
      return false;
    })
    .map((x) => x.def.id);
  return {
    cells,
    cpu,
    events,
    misses,
    responses,
    isrLatency,
    vars,
    writes,
    drops,
    maxQueue,
    stuck,
    mutexWait,
    utilization: busy / sys.duration,
  };
}

/** Liu and Layland bound for rate monotonic scheduling of n tasks. */
export function rmBound(n: number): number {
  return n * (Math.pow(2, 1 / n) - 1);
}

export function utilizationOf(tasks: readonly { c: number; period: number }[]): number {
  return tasks.reduce((s, x) => s + x.c / x.period, 0);
}
