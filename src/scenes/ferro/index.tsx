/** The iron of lesson 18.2, driven by the circuit `m18/ferro`: heat in false colour. */
import { PartScene, number, roundTo } from '../_PartScene';

interface FerroProps {
  temperature?: number;
  power?: number;
  pilot?: number;
  closed?: boolean;
  blown?: boolean;
  /** Opening temperature chosen on the dial (°C). */
  setpoint?: number;
  height?: number;
}

export default function Ferro(p: FerroProps) {
  const setpoint = number(p.setpoint);
  return (
    <PartScene
      part="clothes-iron"
      label="Ferro de passar ligado ao circuito"
      height={p.height}
      cutaway
      props={{
        temperature: roundTo(p.temperature, 2),
        power: number(p.power) > 1 ? 1200 : 0,
        pilot: roundTo(p.pilot, 0.1),
        closed: p.closed !== false,
        blown: p.blown === true,
        dial: setpoint < 140 ? 'seda' : setpoint < 180 ? 'la' : 'algodao',
        heatView: true,
      }}
    />
  );
}
