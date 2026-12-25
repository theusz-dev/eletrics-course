/*
 * A small Ladder language and its scan evaluator (lessons 19.8 to 19.10).
 * Pure: no DOM, no time of its own. A program is a list of rungs; each rung is
 * a series/parallel network of contacts followed by one or more outputs.
 * Addresses: I inputs, Q outputs, M memory bits, T timers, C counters.
 */

export interface Contact {
  id: string;
  kind: 'contact';
  tag: string;
  /** Normally closed: conducts while the bit is 0. */
  nc: boolean;
}

export interface Group {
  id: string;
  kind: 'series' | 'parallel';
  items: LadderNode[];
}

export type LadderNode = Contact | Group;

export type OutputType = 'coil' | 'set' | 'reset' | 'ton' | 'ctu';

export interface Output {
  id: string;
  type: OutputType;
  tag: string;
  /** TON: seconds. CTU: count. */
  preset?: number;
  /** CTU only: the bit that zeroes the count. */
  resetTag?: string;
}

export interface Rung {
  id: string;
  /** `null` is a straight wire: the outputs are always powered. */
  logic: LadderNode | null;
  outputs: Output[];
}

export interface Program {
  rungs: Rung[];
  /** Last number used in an id. */
  seq: number;
}

export type Bits = Record<string, boolean>;

export interface PlcState {
  bits: Bits;
  timers: Record<string, { elapsedMs: number }>;
  counters: Record<string, { count: number; previous: boolean }>;
}

export interface Power {
  in: boolean;
  out: boolean;
}

export const INPUT_TAGS = ['I0', 'I1', 'I2', 'I3', 'I4', 'I5'] as const;
export const OUTPUT_TAGS = ['Q0', 'Q1', 'Q2', 'Q3'] as const;
export const MEMORY_TAGS = ['M0', 'M1', 'M2', 'M3'] as const;
export const TIMER_TAGS = ['T0', 'T1', 'T2', 'T3'] as const;
export const COUNTER_TAGS = ['C0', 'C1', 'C2', 'C3'] as const;

export function tagsFor(type: OutputType): readonly string[] {
  if (type === 'ton') return TIMER_TAGS;
  if (type === 'ctu') return COUNTER_TAGS;
  return [...OUTPUT_TAGS, ...MEMORY_TAGS];
}

export const CONTACT_TAGS: readonly string[] = [
  ...INPUT_TAGS,
  ...OUTPUT_TAGS,
  ...MEMORY_TAGS,
  ...TIMER_TAGS,
  ...COUNTER_TAGS,
];

export function initialState(): PlcState {
  return { bits: {}, timers: {}, counters: {} };
}

/** Whether power gets through `node`; records in/out of every node in `power`. */
export function evaluate(
  node: LadderNode | null,
  bits: Bits,
  powerIn: boolean,
  power: Record<string, Power> = {},
): boolean {
  if (!node) return powerIn;
  let out: boolean;
  if (node.kind === 'contact') {
    out = powerIn && !!bits[node.tag] !== node.nc;
  } else if (node.kind === 'series') {
    out = powerIn;
    for (const item of node.items) out = evaluate(item, bits, out, power);
  } else {
    out = false;
    // Every branch is evaluated, so each one gets its own highlight.
    for (const item of node.items) out = evaluate(item, bits, powerIn, power) || out;
  }
  power[node.id] = { in: powerIn, out };
  return out;
}

/** Runs one rung on the process image, changing `state` (a private copy). */
export function runRung(
  rung: Rung,
  state: PlcState,
  dtMs: number,
  power: Record<string, Power> = {},
): boolean {
  const on = evaluate(rung.logic, state.bits, true, power);
  for (const output of rung.outputs) {
    const { tag, type } = output;
    power[output.id] = { in: on, out: on };
    if (type === 'coil') state.bits[tag] = on;
    else if (type === 'set') {
      if (on) state.bits[tag] = true;
    } else if (type === 'reset') {
      if (on) state.bits[tag] = false;
    } else if (type === 'ton') {
      const preset = (output.preset ?? 1) * 1000;
      const elapsedMs = on ? Math.min(preset, (state.timers[tag]?.elapsedMs ?? 0) + dtMs) : 0;
      state.timers[tag] = { elapsedMs };
      state.bits[tag] = on && elapsedMs >= preset;
    } else {
      const preset = output.preset ?? 1;
      const last = state.counters[tag] ?? { count: 0, previous: false };
      let count = last.count;
      if (output.resetTag && state.bits[output.resetTag]) count = 0;
      else if (on && !last.previous) count = Math.min(9999, count + 1);
      state.counters[tag] = { count, previous: on };
      state.bits[tag] = count >= preset;
    }
  }
  return on;
}

export function copyState(state: PlcState): PlcState {
  return {
    bits: { ...state.bits },
    timers: { ...state.timers },
    counters: { ...state.counters },
  };
}

/** Drops what no output writes any more (the student deleted or changed a coil). */
function forgetUnwritten(program: Program, state: PlcState): void {
  const written = new Set(program.rungs.flatMap((r) => r.outputs.map((o) => o.tag)));
  for (const tag of Object.keys(state.bits)) {
    if (!tag.startsWith('I') && !written.has(tag)) {
      delete state.bits[tag];
      delete state.timers[tag];
      delete state.counters[tag];
    }
  }
}

/**
 * One scan cycle: copy the inputs into the image, run the rungs from top to
 * bottom (a rung already sees what the rungs above wrote) and return the image.
 */
export function scan(
  program: Program,
  state: PlcState,
  inputs: Bits,
  dtMs: number,
): { state: PlcState; power: Record<string, Power> } {
  const next = copyState(state);
  for (const tag of INPUT_TAGS) next.bits[tag] = !!inputs[tag];
  forgetUnwritten(program, next);
  const power: Record<string, Power> = {};
  for (const rung of program.rungs) runRung(rung, next, dtMs, power);
  return { state: next, power };
}

/* ---------- Writing programs in code (challenges, lessons and tests) ---------- */

type Draft = { tag: string; nc: boolean } | { kind: 'series' | 'parallel'; items: Draft[] };

export const no = (tag: string): Draft => ({ tag, nc: false });
export const nc = (tag: string): Draft => ({ tag, nc: true });
export const ser = (...items: Draft[]): Draft => ({ kind: 'series', items });
export const par = (...items: Draft[]): Draft => ({ kind: 'parallel', items });

export const coil = (tag: string): Omit<Output, 'id'> => ({ type: 'coil', tag });
export const set = (tag: string): Omit<Output, 'id'> => ({ type: 'set', tag });
export const reset = (tag: string): Omit<Output, 'id'> => ({ type: 'reset', tag });
export const ton = (tag: string, preset: number): Omit<Output, 'id'> => ({
  type: 'ton',
  tag,
  preset,
});
export const ctu = (tag: string, preset: number, resetTag: string): Omit<Output, 'id'> => ({
  type: 'ctu',
  tag,
  preset,
  resetTag,
});

export function build(...rungs: { logic: Draft | null; outputs: Omit<Output, 'id'>[] }[]): Program {
  let seq = 0;
  const id = (prefix: string) => `${prefix}${++seq}`;
  const node = (d: Draft): LadderNode =>
    'kind' in d
      ? { id: id('g'), kind: d.kind, items: d.items.map(node) }
      : { id: id('c'), kind: 'contact', tag: d.tag, nc: d.nc };
  const built = rungs.map((r) => ({
    id: id('r'),
    logic: r.logic ? node(r.logic) : null,
    outputs: r.outputs.map((o) => ({ ...o, id: id('o') })),
  }));
  return { rungs: built, seq };
}

export const rung = (logic: Draft | null, ...outputs: Omit<Output, 'id'>[]) => ({
  logic,
  outputs,
});
