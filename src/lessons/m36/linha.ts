/**
 * Lessons 36.2, 36.4 and 36.6: the losses of a transmission line. A
 * three-phase line carries P at line voltage V (unity power factor, which
 * the lesson says): I = P/(√3·V) in each phase, Joule losses 3·I²·R and a
 * resistive voltage drop √3·I·R. R is the AC resistance of the phase at
 * operating temperature, from typical values of aluminium conductor steel
 * reinforced (CAA) cables, per km. Bundles of n sub-conductors divide R by n
 * and multiply the ampacity by n. The model keeps V at the sending end and
 * does not solve the power flow: fine for the small losses of a well chosen
 * line, and it says "impossível" when the loss would pass the power itself.
 */

export interface Conductor {
  id: string;
  label: string;
  /** AC resistance per sub-conductor at about 75 °C (Ω/km). */
  ohmsPerKm: number;
  /** Typical ampacity per sub-conductor (A), with sun and light wind. */
  ampacity: number;
  /** Sub-conductors per phase. */
  bundle: number;
  /** Mass of aluminium and steel per sub-conductor (kg/km). */
  kgPerKm: number;
}

export const CONDUCTORS: Conductor[] = [
  {
    id: 'caa-107',
    label: 'CAA de 107 mm² (rede de distribuição)',
    ohmsPerKm: 0.32,
    ampacity: 360,
    bundle: 1,
    kgPerKm: 433,
  },
  {
    id: 'caa-322',
    label: 'CAA de 322 mm² (linha de 138 kV)',
    ohmsPerKm: 0.105,
    ampacity: 790,
    bundle: 1,
    kgPerKm: 1300,
  },
  {
    id: 'caa-4x483',
    label: 'Feixe de 4 × CAA de 483 mm² (linha de 500 kV)',
    ohmsPerKm: 0.07,
    ampacity: 990,
    bundle: 4,
    kgPerKm: 1600,
  },
];

export const findConductor = (id: string) => CONDUCTORS.find((c) => c.id === id) ?? CONDUCTORS[0]!;

/** Line voltages used in Brazil (kV), from distribution to the extra-high voltage grid. */
export const LINE_VOLTAGES = [13.8, 34.5, 69, 138, 230, 345, 500, 765] as const;

export interface LineInput {
  /** Power delivered (W). */
  power: number;
  /** Line voltage (V, between phases). */
  voltage: number;
  /** Length (m). */
  length: number;
  conductor: Conductor;
  /** Parallel circuits (each a full set of three phases). */
  circuits?: number;
}

export type LineStatus = 'boa' | 'alta' | 'sobrecarga' | 'impossivel';

export interface LineResult {
  /** Current in each phase conductor (A). */
  current: number;
  /** Current in each sub-conductor (A). */
  subCurrent: number;
  /** Resistance of one phase of one circuit (Ω). */
  resistance: number;
  /** Joule loss in the whole line (W). */
  loss: number;
  /** Loss as a fraction of the power. */
  lossShare: number;
  /** Voltage drop between phases (V) and as a fraction of V. */
  drop: number;
  dropShare: number;
  /** Fraction of the conductor ampacity in use. */
  loading: number;
  status: LineStatus;
}

/** Above this share of loss, the line is a bad choice (typical project limit). */
export const HIGH_LOSS = 0.05;

export function line(input: LineInput): LineResult {
  const n = input.circuits ?? 1;
  const c = input.conductor;
  const current = input.power / (Math.sqrt(3) * input.voltage) / n;
  const subCurrent = current / c.bundle;
  const resistance = (c.ohmsPerKm * input.length) / 1000 / c.bundle;
  const loss = 3 * current ** 2 * resistance * n;
  const lossShare = loss / input.power;
  const drop = Math.sqrt(3) * current * resistance;
  const dropShare = drop / input.voltage;
  const loading = subCurrent / c.ampacity;
  const status: LineStatus =
    lossShare >= 1 || dropShare >= 1
      ? 'impossivel'
      : loading > 1
        ? 'sobrecarga'
        : lossShare > HIGH_LOSS
          ? 'alta'
          : 'boa';
  return {
    current,
    subCurrent,
    resistance,
    loss,
    lossShare,
    drop,
    dropShare,
    loading,
    status,
  };
}

/**
 * Copper (or aluminium) needed by each system to carry the same power over the
 * same distance with the same loss and the same voltage between conductors,
 * relative to single phase with two wires. Classic result: three-phase with
 * three wires needs 75 %; with a full neutral, 100 %.
 */
export const SYSTEMS = [
  { id: 'mono', label: 'Monofásico, 2 fios', wires: 2, metal: 1 },
  { id: 'tri3', label: 'Trifásico, 3 fios', wires: 3, metal: 0.75 },
  { id: 'tri4', label: 'Trifásico, 3 fios e neutro', wires: 4, metal: 1 },
] as const;

/**
 * Same loss for the same power and the same voltage between conductors: the
 * metal used is wires · (cross-section), and the cross-section needed is
 * proportional to (current² · wires carrying it) / loss. Returns the metal of
 * a system relative to single phase two wires, by first principles (checked
 * against SYSTEMS in the tests).
 */
export function metalRelative(system: (typeof SYSTEMS)[number]['id']): number {
  // Current per conductor for P = 1 and V = 1 between conductors. The
  // neutral carries no current when the load is balanced, but it is sized
  // like a phase.
  const cases = {
    mono: { i: 1, carrying: 2, total: 2 },
    tri3: { i: 1 / Math.sqrt(3), carrying: 3, total: 3 },
    tri4: { i: 1 / Math.sqrt(3), carrying: 3, total: 4 },
  } as const;
  const m = (k: keyof typeof cases) => {
    const s = cases[k];
    // Loss = carrying · i² · ρL/A = 1 → A = carrying · i².
    const area = s.carrying * s.i ** 2;
    return s.total * area;
  };
  return m(system) / m('mono');
}

/**
 * Instantaneous power of a balanced load at time t (s), as a fraction of the
 * average: single phase pulses at 120 Hz between 0 and 2; three phases add to
 * a constant 1 (lesson 36.4).
 */
export function instantPower(t: number, phases: 1 | 3, f = 60): number {
  const w = 2 * Math.PI * f;
  let p = 0;
  for (let k = 0; k < phases; k++) {
    const shift = (2 * Math.PI * k) / 3;
    p += 2 * Math.sin(w * t - shift) ** 2;
  }
  return p / phases;
}

/**
 * Lesson 36.6: cost of an overhead link against its length, AC against DC, in
 * relative units (1 = the cost of 100 km of an AC line of the same power).
 * Typical shape of the published comparisons: DC needs two converter stations
 * that cost as much as some hundreds of km of line, but its line is cheaper
 * (two conductors instead of three, narrower towers) and needs no reactive
 * compensation every few hundred km. The break-even falls a little above 600 km.
 */
export const COST = {
  acTerminals: 0.6,
  acPerKm: 0.01,
  /** Series and shunt compensation added every this many km of AC line. */
  acCompensationEvery: 300,
  acCompensation: 0.45,
  dcTerminals: 4,
  dcPerKm: 0.006,
} as const;

export function acCost(km: number): number {
  return (
    COST.acTerminals +
    COST.acPerKm * km +
    COST.acCompensation * Math.floor(km / COST.acCompensationEvery)
  );
}

export const dcCost = (km: number) => COST.dcTerminals + COST.dcPerKm * km;

/** First length (km, in steps of 10) from which DC is cheaper. */
export function breakEven(): number {
  for (let km = 0; km <= 3000; km += 10) if (dcCost(km) < acCost(km)) return km;
  return Infinity;
}

/**
 * Typical losses per 1.000 km at full load, in the published comparisons of
 * overhead lines of similar power: about 6,7 % for 765 kV AC and 3,5 % for
 * ±800 kV DC, plus about 0,7 % in each converter station.
 */
export const LOSS_PER_1000KM = { ac: 0.067, dc: 0.035, converter: 0.007 } as const;

export function linkLoss(kind: 'ac' | 'dc', km: number): number {
  const lineLoss = LOSS_PER_1000KM[kind] * (km / 1000);
  return kind === 'dc' ? lineLoss + 2 * LOSS_PER_1000KM.converter : lineLoss;
}
