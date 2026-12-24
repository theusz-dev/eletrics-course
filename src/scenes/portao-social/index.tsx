/** Lesson 17.4: the pedestrian gate with the electric lock of the simulation. */
import CenaSimulada, { round } from '../CenaSimulada';

export default function PortaoSocial(p: {
  house?: boolean;
  garden?: boolean;
  open?: boolean;
  current?: number;
  height?: number;
}) {
  const energized = p.house === true || p.garden === true;
  return (
    <CenaSimulada
      part="scene-gate-entrance"
      label="Portão de pedestre com a fechadura da simulação"
      height={p.height}
      props={{ energized, open: p.open === true, current: energized ? round(p.current, 0.05) : 0 }}
      picks={{ botao: { element: 'S1', param: 'pressed', momentary: true } }}
    />
  );
}
