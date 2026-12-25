/*
 * Lesson 29.9: OEE of a shift (availability × performance × quality) and the
 * alarm log of a line that stopped. Pure.
 */

export interface Shift {
  /** Shift length (min). */
  shift: number;
  /** Planned stops: meals, planned cleaning (min). */
  planned: number;
  /** Unplanned stops: breakdowns, waiting, long setups (min). */
  downtime: number;
  /** Ideal rate of the machine (parts per minute). */
  idealRate: number;
  /** Parts made. */
  produced: number;
  /** Parts rejected or reworked. */
  rejected: number;
}

export const DEFAULT_SHIFT: Shift = {
  shift: 480,
  planned: 30,
  downtime: 45,
  idealRate: 60,
  produced: 19000,
  rejected: 400,
};

export function oee(s: Shift) {
  const plannedTime = Math.max(0, s.shift - s.planned);
  const running = Math.max(0, plannedTime - s.downtime);
  const availability = plannedTime > 0 ? running / plannedTime : 0;
  const ideal = running * s.idealRate;
  const performance = ideal > 0 ? Math.min(1, s.produced / ideal) : 0;
  const good = Math.max(0, s.produced - s.rejected);
  const quality = s.produced > 0 ? good / s.produced : 0;
  /** Production above the ideal rate means the ideal rate is wrong. */
  const impossible = ideal > 0 && s.produced > ideal;
  return {
    plannedTime,
    running,
    availability,
    performance,
    quality,
    oee: availability * performance * quality,
    good,
    impossible,
  };
}

export type Priority = 'alta' | 'media' | 'baixa';

export interface Alarm {
  id: string;
  /** Seconds after 14:32:00, with milliseconds. */
  at: number;
  priority: Priority;
  text: string;
  /** The cause of the stop: the first alarm of the chain. */
  cause?: boolean;
}

/**
 * The bottling line stopped at 14:32. The PLC time-stamps every alarm to the
 * millisecond; the panel shows them sorted by priority, which hides the cause.
 */
export const ALARMS: Alarm[] = [
  { id: 'a1', at: 1.84, priority: 'alta', text: 'Esteira 2 parada com produto' },
  { id: 'a2', at: 1.62, priority: 'alta', text: 'Enchedora: falta de garrafa na entrada' },
  { id: 'a3', at: 1.205, priority: 'media', text: 'Inversor da esteira 1: falha F-sobrecorrente' },
  {
    id: 'a4',
    at: 1.204,
    priority: 'baixa',
    text: 'Esteira 1: sensor de acúmulo ocupado há mais de 1 s',
    cause: true,
  },
  { id: 'a5', at: 2.31, priority: 'alta', text: 'Rotuladora: entrada vazia' },
  { id: 'a6', at: 2.9, priority: 'media', text: 'Linha: produção abaixo da meta' },
  { id: 'a7', at: 1.21, priority: 'media', text: 'Esteira 1: motor desligado pelo inversor' },
];

export const PRIORITY_ORDER: Record<Priority, number> = { alta: 0, media: 1, baixa: 2 };

export function sortAlarms(list: Alarm[], by: 'prioridade' | 'tempo'): Alarm[] {
  return [...list].sort((a, b) =>
    by === 'tempo'
      ? a.at - b.at
      : PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.at - a.at,
  );
}

/** "14:32:01,204" */
export function stamp(at: number): string {
  const s = Math.floor(at);
  const ms = Math.round((at - s) * 1000);
  return `14:32:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}
