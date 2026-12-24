/** Lesson 17.1: the fan of the simulation, turning in a bedroom. */
import CenaSimulada, { round } from '../CenaSimulada';

export default function Ventilador(p: {
  rpm?: number;
  humming?: boolean;
  on?: boolean;
  height?: number;
}) {
  return (
    <CenaSimulada
      part="scene-fan-room"
      label="Quarto com o ventilador de teto da simulação"
      height={p.height}
      props={{ rpm: round(p.rpm, 5), humming: p.humming === true, on: p.on === true }}
      picks={{ S1: { element: 'S1', param: 'closed' } }}
    />
  );
}
