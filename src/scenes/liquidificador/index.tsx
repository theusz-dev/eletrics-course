/** The blender motor of lesson 18.4, driven by the circuit `m18/liquidificador`. */
import { PartScene, number, roundTo } from '../_PartScene';

interface LiquidificadorProps {
  rpm?: number;
  sparks?: number;
  /** Turns of the field in use: 1 at speed 3, 1.6 at speed 1. */
  field?: number;
  /** Voltage at the motor (V). */
  voltage?: number;
  height?: number;
}

export default function Liquidificador(p: LiquidificadorProps) {
  const field = number(p.field) || 1;
  return (
    <PartScene
      part="blender"
      label="Motor do liquidificador ligado ao circuito"
      height={p.height}
      cutaway
      props={{
        show: 'motor',
        rpm: Math.min(18000, roundTo(p.rpm, 1000)),
        sparks: roundTo(p.sparks, 0.1),
        brush: number(p.sparks) > 0.5 ? 0.15 : 1,
        speed: Math.abs(number(p.voltage)) < 5 ? 0 : field < 1.15 ? 3 : field < 1.45 ? 2 : 1,
      }}
    />
  );
}
