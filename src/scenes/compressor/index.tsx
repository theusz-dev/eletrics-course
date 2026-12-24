/** The refrigerator compressor of lesson 18.5, driven by the circuit `m18/compressor`. */
import { PartScene, number, roundTo } from '../_PartScene';

interface CompressorProps {
  rpm?: number;
  /** Overload protector closed. */
  closed?: boolean;
  /** Winding temperature (°C). */
  temperature?: number;
  height?: number;
}

export default function Compressor(p: CompressorProps) {
  return (
    <PartScene
      part="refrigerator"
      label="Compressor da geladeira ligado ao circuito"
      height={p.height}
      cutaway
      props={{
        show: 'compressor',
        running: Math.abs(number(p.rpm)) > 200,
        protector: p.closed === false,
        temperature: Math.min(140, Math.max(25, roundTo(p.temperature, 5))),
        heatView: true,
      }}
    />
  );
}
