/**
 * Lesson 38.9: a battery-powered sensor node that wakes up, measures, sends
 * and sleeps again, and the independent watchdog that resets it when the
 * firmware hangs. Currents are typical for a Cortex-M4 at 84 MHz.
 */

export type PowerMode = 'run' | 'sleep' | 'stop' | 'standby';

export const MODES: Record<
  PowerMode,
  { label: string; current: number; wake: number; keepsRam: boolean; what: string }
> = {
  run: {
    label: 'Sempre rodando',
    current: 20e-3,
    wake: 0,
    keepsRam: true,
    what: 'O núcleo nunca para: um laço esperando o tempo passar.',
  },
  sleep: {
    label: 'Sleep',
    current: 6e-3,
    wake: 1e-6,
    keepsRam: true,
    what: 'O núcleo para no WFI; clocks e periféricos continuam. Qualquer interrupção acorda.',
  },
  stop: {
    label: 'Stop',
    current: 300e-6,
    wake: 20e-6,
    keepsRam: true,
    what: 'Para os clocks de alta frequência; a RAM e os registradores ficam. Acorda pelo RTC ou por um pino.',
  },
  standby: {
    label: 'Standby',
    current: 3e-6,
    wake: 350e-6,
    keepsRam: false,
    what: 'Desliga quase tudo e perde a RAM. Acordar é como um reset: o firmware recomeça do início.',
  },
};

export interface Node {
  mode: PowerMode;
  /** Seconds between wake-ups. */
  interval: number;
  /** Seconds awake per wake-up, running at full speed. */
  active: number;
  /** Quiescent current of the voltage regulator, amperes. */
  regulator: number;
  powerLed: boolean;
  batteryMah: number;
}

export const RUN_CURRENT = MODES.run.current;
export const LED_CURRENT = 2e-3;
export const REGULATORS = [
  { id: 'comum', label: 'Regulador linear comum (5 mA parado)', current: 5e-3 },
  { id: 'baixo', label: 'Regulador de baixo consumo (1 µA parado)', current: 1e-6 },
] as const;

export function averageCurrent(n: Node): { avg: number; mcu: number; board: number } {
  const m = MODES[n.mode];
  const awake = Math.min(n.active + m.wake, n.interval);
  const mcu =
    n.mode === 'run'
      ? RUN_CURRENT
      : (RUN_CURRENT * awake + m.current * (n.interval - awake)) / n.interval;
  const board = n.regulator + (n.powerLed ? LED_CURRENT : 0);
  return { avg: mcu + board, mcu, board };
}

/** Hours of battery, with 80 % of the nominal capacity usable. */
export function autonomyHours(n: Node): number {
  return (n.batteryMah * 0.8) / (averageCurrent(n).avg * 1000);
}

export function formatDuration(hours: number): string {
  if (hours < 48) return `${Math.round(hours)} horas`;
  const days = hours / 24;
  if (days < 60) return `${Math.round(days)} dias`;
  const months = days / 30.4;
  if (months < 24) return `${Math.round(months)} meses`;
  return `${(days / 365).toFixed(1).replace('.', ',')} anos`;
}

/* Independent watchdog: 32 kHz internal oscillator, prescaler 4 to 256, 12-bit reload. */
export const LSI = 32_000;
export const IWDG_PRESCALERS = [4, 8, 16, 32, 64, 128, 256] as const;

export function iwdgTimeout(prescaler: number, reload: number): number {
  return (prescaler * (reload + 1)) / LSI;
}

export type KickWhere = 'laco' | 'timer';

export interface WatchdogRun {
  timeout: number;
  /** Time of the watchdog reset, or null if the board stays hung. */
  resetAt: number | null;
  /** The watchdog fired on healthy firmware because the loop is slower than the timeout. */
  falseReset: boolean;
}

/**
 * The main loop takes `loopTime` seconds and kicks the dog once per turn
 * (or a 1 ms timer interrupt kicks it). At `hangAt` the main loop hangs
 * waiting on a sensor that never answers; interrupts keep running.
 */
export function watchdogRun(
  prescaler: number,
  reload: number,
  where: KickWhere,
  loopTime: number,
  hangAt: number,
): WatchdogRun {
  const timeout = iwdgTimeout(prescaler, reload);
  if (where === 'laco' && loopTime > timeout)
    return { timeout, resetAt: timeout, falseReset: true };
  if (where === 'timer') return { timeout, resetAt: null, falseReset: false };
  const lastKick = Math.floor(hangAt / loopTime) * loopTime;
  return { timeout, resetAt: lastKick + timeout, falseReset: false };
}
