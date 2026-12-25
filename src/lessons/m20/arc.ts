/**
 * Lesson 20.7: contacts opening a circuit of 10 A, in DC and in 60 Hz AC, with
 * a simplified arc: it holds a voltage that grows with the gap. In DC the arc
 * lasts until that voltage passes the source's; in AC it goes out at the first
 * zero of the current after the contacts have separated a little. Unit-tested.
 */

/** Voltage of the arc (V) with contacts `gap` mm apart. */
export const arcVoltage = (gap: number) => 25 + 5 * gap;
export const CURRENT = 10;

export interface ArcResult {
  /** [time in ms, current in A] */
  points: [number, number][];
  /** When the current stops (ms), or null if the arc is still there at the end. */
  off: number | null;
}

/**
 * @param volts source voltage (DC) or RMS voltage (AC)
 * @param speed contact speed (mm/ms)
 */
export function open(kind: 'dc' | 'ac', volts: number, speed: number, end = 100): ArcResult {
  const points: [number, number][] = [];
  const resistance = volts / CURRENT;
  const dt = 0.1;
  const start = 4;
  let off: number | null = null;
  let previous = 0;
  for (let t = 0; t <= end + 1e-9; t += dt) {
    const source =
      kind === 'dc' ? volts : volts * Math.SQRT2 * Math.sin((2 * Math.PI * 60 * t) / 1000);
    let i = source / resistance;
    if (off !== null) i = 0;
    else if (t > start) {
      const gap = speed * (t - start);
      const drop = arcVoltage(gap);
      i = Math.sign(source) * Math.max(0, (Math.abs(source) - drop) / resistance);
      const crossed = previous !== 0 && Math.sign(source) !== Math.sign(previous) && gap > 0.5;
      if ((kind === 'dc' && drop >= volts) || (kind === 'ac' && crossed)) {
        off = t;
        i = 0;
      }
    }
    previous = source;
    points.push([t, i]);
  }
  return { points, off };
}
