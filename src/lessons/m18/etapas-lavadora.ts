/**
 * The washing machine of lessons 18.6 and 18.7: what the board switches on in
 * each step, and what it waits for before going on. One wash, one drain and
 * one spin; a real cycle repeats this with the rinses. Times in minutes,
 * water in litres, from a typical 11 kg top-load machine.
 */
export type Phase =
  'parada' | 'enchendo' | 'lavando' | 'drenando' | 'centrifugando' | 'fim' | 'erro';
export type WasherFault = 'nenhum' | 'valvula' | 'mangueira' | 'bomba' | 'trava' | 'fuga';

export interface Washer {
  phase: Phase;
  /** Minutes since the cycle started. */
  t: number;
  /** Minutes in the current phase. */
  inPhase: number;
  /** Water in the tub (L). */
  water: number;
  /** Basket speed in the spin (rpm). */
  spin: number;
  /** Residual current device tripped: the whole machine is dead. */
  tripped: boolean;
  /** Phase that did not end in time. */
  failed?: Phase;
}

export const LEVEL = 90;
/** Overflow is close: the drawing calls this a full tub. */
export const TUB = 130;
const INLET = 18;
const DRAIN = 30;
export const WASH_TIME = 10;
export const SPIN_TIME = 6;
export const SPIN_SPEED = 750;
/** The board gives up on a step after this long. */
export const TIMEOUT = 7;

export const initialWasher = (): Washer => ({
  phase: 'parada',
  t: 0,
  inPhase: 0,
  water: 0,
  spin: 0,
  tripped: false,
});

export const startWasher = (): Washer => ({ ...initialWasher(), phase: 'enchendo' });

export interface WasherSignals {
  valve: boolean;
  motor: 'parado' | 'vaivem' | 'centrifuga';
  pump: boolean;
  lock: boolean;
  /** Pressure switch: the board reads "full" / "empty". */
  full: boolean;
  empty: boolean;
  /** Lock feedback read by the board. */
  locked: boolean;
}

export function signals(m: Washer, fault: WasherFault = 'nenhum'): WasherSignals {
  const on = !m.tripped;
  const spinning = m.phase === 'centrifugando';
  const locked = on && spinning && fault !== 'trava';
  return {
    valve: on && m.phase === 'enchendo',
    motor: on && m.phase === 'lavando' ? 'vaivem' : locked ? 'centrifuga' : 'parado',
    pump: on && (m.phase === 'drenando' || spinning),
    lock: on && spinning,
    full: fault !== 'mangueira' && m.water >= LEVEL - 0.01,
    empty: fault === 'mangueira' || m.water <= 2,
    locked,
  };
}

/** Advances the machine by `dt` minutes (use steps of 0.1 or less). */
export function stepWasher(m: Washer, dt: number, fault: WasherFault = 'nenhum'): Washer {
  if (m.tripped || ['parada', 'fim', 'erro'].includes(m.phase)) return m;
  const s = signals(m, fault);
  if (fault === 'fuga' && s.pump) return { ...m, tripped: true, spin: 0 };
  const next: Washer = { ...m, t: m.t + dt, inPhase: m.inPhase + dt };
  if (s.valve && fault !== 'valvula') next.water = Math.min(TUB, m.water + INLET * dt);
  if (s.pump && fault !== 'bomba') next.water = Math.max(0, m.water - DRAIN * dt);
  next.spin = s.motor === 'centrifuga' ? Math.min(SPIN_SPEED, m.spin + SPIN_SPEED * dt) : 0;

  const seen = signals(next, fault);
  const go = (phase: Phase): Washer => ({
    ...next,
    phase,
    inPhase: 0,
    spin: phase === 'fim' ? 0 : next.spin,
  });
  const fail = (): Washer => ({ ...next, phase: 'erro', failed: m.phase, spin: 0 });
  switch (m.phase) {
    case 'enchendo':
      return seen.full ? go('lavando') : next.inPhase >= TIMEOUT ? fail() : next;
    case 'lavando':
      return next.inPhase >= WASH_TIME ? go('drenando') : next;
    case 'drenando':
      return seen.empty ? go('centrifugando') : next.inPhase >= TIMEOUT ? fail() : next;
    default:
      if (!seen.locked) return next.inPhase >= 1 ? fail() : next;
      return next.inPhase >= SPIN_TIME ? go('fim') : next;
  }
}

export const PHASE_NAMES: Record<Phase, string> = {
  parada: 'Parada',
  enchendo: 'Enchendo',
  lavando: 'Lavando',
  drenando: 'Drenando',
  centrifugando: 'Centrifugando',
  fim: 'Fim do ciclo',
  erro: 'Parou com erro',
};
