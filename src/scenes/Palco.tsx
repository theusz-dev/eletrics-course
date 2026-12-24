/**
 * A 3D scene inside an activity: the kit's viewer with stable props, plus the
 * clicks on the points of the scene (`Pickable`). The activity must offer the
 * same actions in its own HTML controls, for the keyboard and for browsers
 * without WebGL.
 */
import { useMemo, useRef } from 'react';
import Viewer from '../three/core/Viewer';
import type { PartProps } from '../three/types';
import { useToque } from './use-toque';
import './palco.css';

const POSTERS = import.meta.glob<string>(
  ['../three/posters/scene-*.webp', '../three/posters/{sliding-gate,wire-splice}.webp'],
  { eager: true, query: '?url', import: 'default' },
);

const nothing = () => {};

export default function Palco({
  part,
  props,
  label,
  height = 380,
  onPick = nothing,
}: {
  part: string;
  props: PartProps;
  label: string;
  height?: number;
  onPick?: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(props);
  const stable = useMemo(() => JSON.parse(key) as PartProps, [key]);
  useToque(root, onPick);
  return (
    <div ref={root} className="palco">
      <Viewer
        part={part}
        props={stable}
        label={label}
        height={height}
        poster={POSTERS[`../three/posters/${part}.webp`]}
      />
    </div>
  );
}
