/*
 * The PLC scan in slow motion (lesson 19.8), one phase at a time: read the
 * inputs into the input image, run the rungs, write the outputs, housekeeping.
 * Pure.
 */
import {
  build,
  coil,
  initialState,
  nc,
  no,
  par,
  rung,
  runRung,
  ser,
  copyState,
  type Bits,
  type PlcState,
  type Power,
} from '../ladder/program';

export const PROGRAM = build(
  rung(ser(par(no('I0'), no('Q0')), no('I1')), coil('Q0')),
  rung(no('Q0'), coil('Q1')),
  rung(nc('Q0'), coil('Q2')),
);

export const SYMBOLS: Record<string, string> = {
  I0: 'B1 liga',
  I1: 'B0 (NF)',
  Q0: 'K1 motor',
  Q1: 'H1 ligado',
  Q2: 'H2 parado',
};

export const INPUTS = ['I0', 'I1'] as const;
export const OUTPUTS = ['Q0', 'Q1', 'Q2'] as const;

export type Phase =
  | { kind: 'entradas' }
  | { kind: 'degrau'; index: number }
  | { kind: 'saidas' }
  | { kind: 'servicos' };

export const PHASES: Phase[] = [
  { kind: 'entradas' },
  ...PROGRAM.rungs.map((_, index): Phase => ({ kind: 'degrau', index })),
  { kind: 'saidas' },
  { kind: 'servicos' },
];

export interface ScanModel {
  /** Index in PHASES of the phase that runs on the next step. */
  next: number;
  /** Process image: inputs as last read, memories and outputs as computed. */
  plc: PlcState;
  /** What is on the output terminals. */
  terminals: Bits;
  power: Record<string, Power>;
  /** Completed scans. */
  cycles: number;
  /** A quick tap on B1 waiting to be seen by a read. */
  tap: 'nenhum' | 'agora' | 'lido' | 'perdido';
}

export const initialScan = (): ScanModel => ({
  next: 0,
  plc: initialState(),
  terminals: {},
  power: {},
  cycles: 0,
  tap: 'nenhum',
});

/** B1 pressed and released before the next step. */
export const tapB1 = (model: ScanModel): ScanModel => ({ ...model, tap: 'agora' });

/** Runs one phase. `field` is what is on the input terminals right now. */
export function stepScan(model: ScanModel, field: Bits): ScanModel {
  const phase = PHASES[model.next]!;
  const plc = copyState(model.plc);
  let { terminals, power, cycles, tap } = model;
  if (phase.kind === 'entradas') {
    for (const tag of INPUTS) plc.bits[tag] = !!field[tag] || (tag === 'I0' && tap === 'agora');
    if (tap === 'agora') tap = 'lido';
    power = {};
  } else {
    // The tap ended before the next read: the PLC never knew about it.
    if (tap === 'agora') tap = 'perdido';
    if (phase.kind === 'degrau') {
      power = { ...power };
      runRung(PROGRAM.rungs[phase.index]!, plc, 0, power);
    } else if (phase.kind === 'saidas') {
      terminals = Object.fromEntries(OUTPUTS.map((tag) => [tag, !!plc.bits[tag]]));
    } else cycles += 1;
  }
  return { next: (model.next + 1) % PHASES.length, plc, terminals, power, cycles, tap };
}
