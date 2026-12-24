/** Lesson 17.2: the staircase of the simulation. */
import CenaSimulada, { round } from '../CenaSimulada';

export default function Escada(p: {
  lamp?: number;
  low?: boolean;
  high?: boolean;
  presence?: boolean;
  height?: number;
}) {
  return (
    <CenaSimulada
      part="scene-staircase"
      label="Escada com os dois interruptores e o sensor da simulação"
      height={p.height}
      props={{
        lamp: round(p.lamp, 0.05),
        low: p.low === true,
        high: p.high === true,
        presence: p.presence === true,
      }}
      picks={{
        S1: { element: 'S1', param: 'actuated' },
        S2: { element: 'S2', param: 'actuated' },
        PS: { element: 'PS', param: 'closed' },
      }}
    />
  );
}
