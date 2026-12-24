/** Lesson 21.7: the electric fence of the simulation on a house wall. */
import CenaSimulada, { round } from '../CenaSimulada';

export default function CercaEletrica(p: {
  intact?: boolean;
  branch?: boolean;
  person?: boolean;
  rod?: boolean;
  pulses?: number;
  alarm?: boolean;
  height?: number;
}) {
  return (
    <CenaSimulada
      part="scene-electric-fence"
      label="Cerca elétrica sobre o muro, com o eletrificador e a haste de aterramento"
      height={p.height}
      picks={{
        fio: { element: 'CORTE', param: 'closed' },
        galho: { element: 'SG', param: 'closed' },
        pessoa: { element: 'SP', param: 'closed' },
        haste: { element: 'HASTE', param: 'closed' },
      }}
      props={{
        intact: p.intact !== false,
        branch: p.branch === true,
        person: p.person === true,
        rod: p.rod !== false,
        pulses: round(p.pulses, 1),
        alarm: p.alarm === true,
      }}
    />
  );
}
