/** Lessons 12.6 and 17.7: the smart relay behind the wall switch, in the room. */
import CenaSimulada, { round } from '../CenaSimulada';

export default function SalaInteligente(p: {
  lamp?: number;
  app?: boolean;
  wallSwitch?: boolean;
  height?: number;
}) {
  return (
    <CenaSimulada
      part="scene-smart-room"
      label="Sala com o relé inteligente da simulação"
      height={p.height}
      props={{
        lamp: round(p.lamp, 0.05),
        day: 0.1,
        person: -1,
        sensor: false,
        network: true,
        switchOn: p.wallSwitch === true,
        hop: p.app === true ? 'roteador>rele' : '',
      }}
      picks={{ interruptor: { element: 'S2', param: 'closed' } }}
    />
  );
}
