/**
 * Pacing of animated views. A device without a graphics card can take a large
 * part of a second per frame; drawing back to back would leave the page no
 * time to answer clicks. When a frame is that slow, the next one waits as long
 * as the last one took. Fast devices are not affected.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect } from 'react';

/** Frames above this (ms) are slow. */
const SLOW = 80;
/** Longest pause between two frames (ms). */
const LONGEST = 1200;

interface Pace {
  waiting: boolean;
  /** Somebody asked for a frame during the pause. */
  wanted: boolean;
  /** Time the last frame held the page (ms). */
  cost: number;
}

/** One pace per canvas, found by the renderer's internal state. */
const paces = new WeakMap<object, Pace>();

function paceOf(key: object): Pace {
  let pace = paces.get(key);
  if (!pace) paces.set(key, (pace = { waiting: false, wanted: false, cost: 0 }));
  return pace;
}

/** Asks for another frame of an animation: at once, or after the current pause. */
export function useNextFrame(): () => void {
  const key = useThree((s) => s.internal);
  const invalidate = useThree((s) => s.invalidate);
  return useCallback(() => {
    const pace = paceOf(key);
    if (pace.waiting) pace.wanted = true;
    else invalidate();
  }, [key, invalidate]);
}

/** Measures the frames of its canvas. Must come before the content. */
export function Pacer() {
  const key = useThree((s) => s.internal);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => () => void paces.delete(key), [key]);

  useFrame(() => {
    const pace = paceOf(key);
    const start = performance.now();
    const pause = pace.cost > SLOW && !pace.waiting;
    if (pause) pace.waiting = true;
    // The next animation frame comes once the page is free again.
    requestAnimationFrame(() => {
      pace.cost = performance.now() - start;
      if (!pause) return;
      window.setTimeout(
        () => {
          pace.waiting = false;
          if (!pace.wanted) return;
          pace.wanted = false;
          invalidate();
        },
        Math.min(pace.cost, LONGEST),
      );
    });
  });
  return null;
}
