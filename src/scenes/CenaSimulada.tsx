/**
 * A real-life scene driven by a simulation: shows a 3D part whose props come
 * from the circuit (src/circuit/SimBinding.tsx), and turns a click on a point
 * of the scene into the matching control of the circuit. The control panel of
 * the simulation keeps the same controls for the keyboard.
 */
import { useEffect, useRef } from 'react';
import { useSim } from '../circuit/ui/context';
import type { PartProps } from '../three/types';
import Palco from './Palco';

/** The control a point of the scene works: element, parameter and how. */
export interface PickTarget {
  element: string;
  param: string;
  momentary?: boolean;
}

const HOLD_MS = 1500;

/** Rounds a readout, so that tiny changes do not redraw the scene. */
export const round = (value: unknown, step: number, fallback = 0) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Number((Math.round(n / step) * step).toFixed(4));
};

export default function CenaSimulada({
  part,
  props,
  label,
  height,
  picks,
}: {
  part: string;
  props: PartProps;
  label: string;
  height?: number;
  picks?: Record<string, PickTarget>;
}) {
  const sim = useSim();
  const release = useRef<{ timer: number; run: () => void } | null>(null);

  useEffect(
    () => () => {
      if (!release.current) return;
      window.clearTimeout(release.current.timer);
      release.current.run();
    },
    [],
  );

  const pick = (id: string) => {
    const target = picks?.[id];
    if (!target) return;
    const { element, param, momentary } = target;
    if (!momentary) {
      sim.setParam(
        element,
        param,
        sim.value(`${element}.${param}`, sim.store.getState().frame) !== true,
      );
      return;
    }
    if (release.current) return;
    sim.setParam(element, param, true);
    const run = () => {
      release.current = null;
      sim.setParam(element, param, false);
    };
    release.current = { timer: window.setTimeout(run, HOLD_MS), run };
  };

  return <Palco part={part} props={props} label={label} height={height} onPick={pick} />;
}
