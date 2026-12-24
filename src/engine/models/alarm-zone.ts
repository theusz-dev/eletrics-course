/**
 * How an alarm panel reads a wired zone. The panel feeds the zone through an
 * internal resistor and measures the voltage left on the terminals, which
 * tells the resistance of the loop. What each resistance means depends on
 * how the sensor was wired. Pure: used by the `alarm-panel` device and by
 * the lesson 21.7 widget.
 */

/** `nf`/`na`: bare contact. `eol`: one end-of-line resistor. `deol`: two of them. */
export type ZoneWiring = 'nf' | 'na' | 'eol' | 'deol';

/** `normal`; `violada`: the sensor opened; `curto`, `cortada`: someone touched the cable. */
export type ZoneStatus = 'normal' | 'violada' | 'curto' | 'cortada';

/** Limits between the readings, as multiples of the end-of-line resistor. */
const SHORT = 0.5;
const ONE = 1.5;
const TWO = 3;

/** Loop resistance (Ω) from the zone voltage; Infinity for an open loop. */
export function loopResistance(volts: number, supply: number, pullUp: number): number {
  const missing = supply - volts;
  if (missing <= supply * 1e-4) return Infinity;
  return Math.max(0, (volts * pullUp) / missing);
}

/** What the panel concludes from the loop resistance. */
export function zoneStatus(wiring: ZoneWiring, ohms: number, eol: number): ZoneStatus {
  const k = ohms / eol;
  switch (wiring) {
    case 'nf':
      return k < SHORT ? 'normal' : 'violada';
    case 'na':
      return k < SHORT ? 'violada' : 'normal';
    case 'eol':
      // An open sensor and a cut cable read the same: both open the loop.
      return k < SHORT ? 'curto' : k < ONE ? 'normal' : 'violada';
    case 'deol':
      return k < SHORT ? 'curto' : k < ONE ? 'normal' : k < TWO ? 'violada' : 'cortada';
  }
}

/** Someone touched the cable: this sounds even with the alarm disarmed. */
export const isTamper = (status: ZoneStatus): boolean => status === 'curto' || status === 'cortada';
