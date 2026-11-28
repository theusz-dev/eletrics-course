/**
 * What the control board of the sliding gate does with the remote, the
 * limit switches and the photocell, in the simplified form the lessons of
 * module 16 describe: each press cycles open, stop, close; the limit switches
 * stop the motor at the ends; the photocell reverses a closing gate and
 * keeps an open one from closing; the optional automatic close waits a pause
 * and closes. Pure functions, tested in ./logica.test.ts.
 */
export type Motion = 'parado' | 'abrindo' | 'fechando';

export interface GateState {
  /** 0 = closed, 1 = open. */
  position: number;
  motion: Motion;
  /** Direction of the last movement, to reverse after a stop. */
  last: 'abrindo' | 'fechando';
  /** Seconds left of the automatic-close pause, or null. */
  pause: number | null;
  /** The last thing the board did, in pt-BR. */
  event: string;
}

export interface GateSettings {
  /** Seconds for a full travel. */
  travel: number;
  autoClose: boolean;
  /** Pause before the automatic close (s). */
  pauseTime: number;
}

export const DEFAULTS: GateSettings = { travel: 12, autoClose: false, pauseTime: 6 };

export const initial = (position = 0): GateState => ({
  position,
  motion: 'parado',
  last: 'fechando',
  pause: null,
  event: position <= 0 ? 'Portão fechado.' : 'Portão parado.',
});

/** A press of the remote (or of the push-button). */
export function press(s: GateState, obstacle: boolean): GateState {
  if (s.motion !== 'parado') {
    return {
      ...s,
      motion: 'parado',
      pause: null,
      event: 'Parou no meio: o próximo toque inverte o sentido.',
    };
  }
  const next: Motion =
    s.position <= 0
      ? 'abrindo'
      : s.position >= 1
        ? 'fechando'
        : s.last === 'abrindo'
          ? 'fechando'
          : 'abrindo';
  if (next === 'fechando' && obstacle) {
    return { ...s, event: 'Fotocélula interrompida: a central não deixa fechar.' };
  }
  return {
    ...s,
    motion: next,
    last: next,
    pause: null,
    event: next === 'abrindo' ? 'Abrindo: o giroflex pisca.' : 'Fechando: o giroflex pisca.',
  };
}

/** Advances the gate by `dt` seconds. */
export function tick(s: GateState, dt: number, obstacle: boolean, cfg: GateSettings): GateState {
  if (s.motion === 'abrindo') {
    const position = s.position + dt / cfg.travel;
    if (position >= 1) {
      return {
        ...s,
        position: 1,
        motion: 'parado',
        pause: cfg.autoClose ? cfg.pauseTime : null,
        event: 'Fim de curso de abertura: o ímã chegou ao sensor e a central desligou o motor.',
      };
    }
    return { ...s, position };
  }
  if (s.motion === 'fechando') {
    if (obstacle) {
      return {
        ...s,
        motion: 'abrindo',
        last: 'abrindo',
        event: 'Fotocélula interrompida durante o fechamento: a central inverte e reabre o portão.',
      };
    }
    const position = s.position - dt / cfg.travel;
    if (position <= 0) {
      return {
        ...s,
        position: 0,
        motion: 'parado',
        event: 'Fim de curso de fechamento: portão fechado e motor desligado.',
      };
    }
    return { ...s, position };
  }
  if (s.pause !== null && cfg.autoClose) {
    if (obstacle) return { ...s, pause: cfg.pauseTime };
    const pause = s.pause - dt;
    if (pause <= 0) {
      return {
        ...s,
        pause: null,
        motion: 'fechando',
        last: 'fechando',
        event: 'Fechamento automático: acabou a pausa.',
      };
    }
    return { ...s, pause };
  }
  return s;
}

/** Which limit switch the reed sensor reads now. */
export const limit = (s: GateState) =>
  s.position >= 1 ? 'abertura' : s.position <= 0 ? 'fechamento' : null;
