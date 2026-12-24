/**
 * Lesson 11.5: the output of the 555 in real time, for the LED of the 3D
 * board. Astable: high and low for the calculated times; blinking faster
 * than the eye follows, the LED just looks dimmer, by the duty cycle.
 * Monostable: high for `pulse` seconds after the button.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../m08/reduced-motion';

export type Timing = { high: number; low: number } | { pulse: number };

/** Above this frequency the blinking is drawn as a steady, dimmer light (also kinder to the eye). */
export const FASTEST_BLINK = 3;
/** Longest delay a browser timer takes (ms). */
const MAX_DELAY = 2 ** 31 - 1;
/** Most a single frame advances the one-shot pulse (s): a stalled page must not swallow it. */
const MAX_FRAME = 0.1;

export interface TimerOutput {
  /** 0 = low, 1 = high; in between when the blinking is too fast to see. */
  level: number;
  pressed: boolean;
  trigger: () => void;
  note: string;
}

/** Steady level for an astable that cannot be shown blinking, or null when it can. */
export function steadyLevel(timing: Timing, reduced: boolean): number | null {
  if ('pulse' in timing) return null;
  const { high, low } = timing;
  return reduced || 1 / (high + low) > FASTEST_BLINK ? high / (high + low) : null;
}

export function useTimerOutput(timing: Timing): TimerOutput {
  const reduced = usePrefersReducedMotion();
  const astable = !('pulse' in timing);
  const high = astable ? timing.high : timing.pulse;
  const low = astable ? timing.low : 0;
  const steady = steadyLevel(timing, reduced);
  const [on, setOn] = useState(false);
  const [pressed, setPressed] = useState(false);
  const timers = useRef<number[]>([]);
  const frame = useRef(0);

  useEffect(() => {
    const clear = () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
      cancelAnimationFrame(frame.current);
    };
    const later = (fn: () => void, seconds: number) => {
      timers.current = [window.setTimeout(fn, Math.min(seconds * 1000, MAX_DELAY))];
    };
    if (astable && steady === null) {
      const phase = (level: boolean) => {
        setOn(level);
        later(() => phase(!level), level ? high : low);
      };
      later(() => phase(true), 0);
    } else {
      later(() => setOn(false), 0);
    }
    return () => {
      clear();
      setPressed(false);
    };
  }, [astable, steady, high, low]);

  const trigger = useCallback(() => {
    setPressed(true);
    // While the output is high the flip-flop is already set: a new press does nothing.
    if (!on) {
      // A pending "start low" must not cut the pulse short.
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
      setOn(true);
      // Counted in drawn frames, so the pulse is seen even if the 3D view stalls the page.
      let last: number | null = null;
      let left = high;
      const tick = (now: number) => {
        if (last !== null) left -= Math.min((now - last) / 1000, MAX_FRAME);
        last = now;
        if (left <= 0) setOn(false);
        else frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    }
    timers.current.push(window.setTimeout(() => setPressed(false), 180));
  }, [on, high]);

  let note: string;
  if (!astable) {
    note = on
      ? 'Saída em nível alto: o LED fica aceso até o tempo acabar.'
      : 'Saída em nível baixo, esperando o disparo.';
  } else if (steady === null) {
    note = 'O LED pisca aqui no mesmo ritmo que piscaria na bancada.';
  } else if (reduced && 1 / (high + low) <= FASTEST_BLINK) {
    note = 'Seu sistema pede menos movimento, então o LED fica com um brilho fixo.';
  } else {
    note = 'Rápido demais para mostrar piscando: o LED aparece com o brilho médio.';
  }
  return { level: steady ?? (on ? 1 : 0), pressed, trigger, note };
}
