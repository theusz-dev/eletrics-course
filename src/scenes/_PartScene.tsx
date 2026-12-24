/**
 * A scene made of one part of the 3D kit, driven by a simulation: the same
 * viewer as <Model3D> (orbit, exploded view, cutaway, full screen). The
 * readouts change every frame; the part only re-renders when a rounded value
 * changes, so callers round what they pass.
 */
import { useMemo } from 'react';
import { getPoster } from '../three/catalog';
import Viewer from '../three/core/Viewer';
import type { PartProps } from '../three/types';

export interface PartSceneProps {
  part: string;
  label: string;
  props: PartProps;
  height?: number;
  cutaway?: boolean;
}

export const number = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
/** Rounds to a multiple of `step`. */
export const roundTo = (v: unknown, step: number) => Math.round(number(v) / step) * step;

export function PartScene({ part, label, props, height = 360, cutaway = false }: PartSceneProps) {
  const key = JSON.stringify(props);
  const stable = useMemo(() => JSON.parse(key) as PartProps, [key]);
  return (
    <Viewer
      part={part}
      label={label}
      props={stable}
      height={height}
      cutaway={cutaway}
      poster={getPoster(part)}
    />
  );
}
