/** Lesson 12.3: the dusk-to-dawn light in a living room, with the day outside. */
import CenaSimulada, { round } from '../CenaSimulada';

export default function LuzAutomatica(p: { lux?: number; lamp?: number; height?: number }) {
  // 1 lx is night, 1.000 lx a bright day (log scale, like the slider).
  const day = Math.min(1, Math.max(0, Math.log10(Math.max(p.lux ?? 100, 0.5)) / 3));
  return (
    <CenaSimulada
      part="scene-smart-room"
      label="Sala com a luz automática da simulação"
      height={p.height}
      props={{ lamp: round(p.lamp, 0.05), day: round(day, 0.05), person: -1, sensor: false }}
    />
  );
}
