/** The table fan of lesson 18.3, driven by the circuit `m18/ventilador-de-mesa`. */
import { PartScene, number, roundTo } from '../_PartScene';
import { speedKey } from './speed-key';

interface VentiladorMesaProps {
  rpm?: number;
  humming?: boolean;
  blown?: boolean;
  temperature?: number;
  /** Voltage across the speed coil and its current: together they tell the key. */
  coilVolts?: number;
  current?: number;
  height?: number;
}

export default function VentiladorMesa(p: VentiladorMesaProps) {
  return (
    <PartScene
      part="desk-fan"
      label="Ventilador de mesa ligado ao circuito"
      height={p.height}
      props={{
        rpm: roundTo(p.rpm, 20),
        humming: p.humming === true,
        blown: p.blown === true,
        speed: speedKey(number(p.coilVolts), number(p.current)),
        temperature: roundTo(p.temperature, 5),
        heatView: true,
      }}
    />
  );
}
