/** Lesson 19.1: the contactor of the simulation, pulled in by its coil. */
import { useMemo } from 'react';
import Viewer from '../../three/core/Viewer';

export default function Contator({
  energized,
  height = 380,
}: {
  energized?: boolean;
  height?: number;
}) {
  const on = energized === true;
  const props = useMemo(() => ({ energized: on, coilVoltage: 127, transparentCover: true }), [on]);
  return <Viewer part="contactor" props={props} label="Contator da simulação" height={height} />;
}
