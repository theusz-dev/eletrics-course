/** Lesson 17.5: the headlights, fuse and relay of the simulation on a car. */
import CenaSimulada, { round } from '../CenaSimulada';

export default function Farol(p: {
  left?: number;
  right?: number;
  relay?: boolean;
  blown?: boolean;
  amps?: number;
  short?: boolean;
  height?: number;
}) {
  return (
    <CenaSimulada
      part="scene-car-front"
      label="Frente do carro com os faróis da simulação"
      height={p.height}
      props={{
        left: round(p.left, 0.05),
        right: round(p.right, 0.05),
        relayOn: p.relay === true,
        fuseBlown: p.blown === true,
        short: p.short === true,
      }}
    />
  );
}
