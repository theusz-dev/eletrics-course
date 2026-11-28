/**
 * Lesson 17.4: how much of the door phone's 12 V reaches the electric lock at
 * the gate. The transformer is modelled as its no-load voltage behind a small
 * internal resistance, fitted to the `m17/porteiro` simulation (13,2 V and
 * 0,88 Ω). The lock is 12 Ω and releases at 60 % of its rated 1 A. Copper at
 * 0,0172 Ω·mm²/m; the cable resistance counts the way out and back.
 */
export const SOURCE = { open: 13.2, internal: 0.88 } as const;
export const LOCK = { resistance: 12, rated: 1, release: 0.6 } as const;
const RHO = 0.0172;

export interface Conductor {
  id: string;
  label: string;
  /** Cross-section of one conductor, mm². */
  section: number;
}

const round = (d: number) => Number(((Math.PI * d * d) / 4).toFixed(4));

export const CONDUCTORS: Conductor[] = [
  { id: 'cci-040', label: 'Cabo de interfone, fios de 0,40 mm', section: round(0.4) },
  { id: 'cci-050', label: 'Cabo de interfone, fios de 0,50 mm', section: round(0.5) },
  { id: 'pp-075', label: 'Cabo PP de 0,75 mm²', section: 0.75 },
  { id: 'pp-150', label: 'Cabo PP de 1,5 mm²', section: 1.5 },
];

export interface GateRun {
  metres: number;
  section: number;
  /** Pairs joined in parallel (1 to 3). */
  pairs: number;
}

export interface GateResult {
  cable: number;
  current: number;
  lockVoltage: number;
  cableDrop: number;
  opens: boolean;
  /** Longest run, in metres, that still opens the lock with this cable. */
  maxMetres: number;
}

/** Resistance of the run, out and back, with the pairs in parallel. */
export const cableResistance = ({ metres, section, pairs }: GateRun) =>
  (2 * metres * RHO) / section / pairs;

export function gate(run: GateRun): GateResult {
  const cable = cableResistance(run);
  const current = SOURCE.open / (SOURCE.internal + cable + LOCK.resistance);
  const budget = SOURCE.open / LOCK.release - SOURCE.internal - LOCK.resistance;
  return {
    cable,
    current,
    lockVoltage: current * LOCK.resistance,
    cableDrop: current * cable,
    opens: current >= LOCK.release,
    maxMetres: (budget * run.section * run.pairs) / (2 * RHO),
  };
}
