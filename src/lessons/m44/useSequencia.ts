/**
 * Plays the steps of a bench test in the 3D scene: starts at 0 each time
 * `run` changes to a new number above zero and stops at the last step.
 */
import { useEffect, useState } from 'react';

export function useSequencia(run: number | string, steps: number, ms = 1300): number {
  const [now, setNow] = useState({ run, step: 0 });
  const step = now.run === run ? now.step : 0;
  useEffect(() => {
    if (!run || step >= steps - 1) return;
    const id = window.setTimeout(() => setNow({ run, step: step + 1 }), ms);
    return () => window.clearTimeout(id);
  }, [run, step, steps, ms]);
  return step;
}
