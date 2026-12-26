/**
 * Lessons 33.1 to 33.3: energy of a plant over the year, the power of falling
 * water and the choice of turbine. Pure functions, tested in m33.test.ts.
 * Profiles and capacity factors are typical values for Brazil, rounded, as
 * the lessons say; they are not data of any particular plant.
 */

export const G = 9.81;
export const WATER_DENSITY = 1000;
/** Hours in a year. */
export const YEAR_HOURS = 8760;
/** Typical monthly use of a Brazilian home (kWh), the figure the lessons quote. */
export const HOME_KWH_MONTH = 160;

export type PlantId = 'hidro' | 'pch' | 'eolica-ne' | 'eolica-sul' | 'solar';

export interface PlantType {
  id: PlantId;
  label: string;
  /** Typical capacity factor (0 to 1). */
  capacityFactor: number;
  /**
   * Typical shape of the output over the year, January to December
   * (any scale: `monthlyEnergy` normalises it).
   */
  profile: number[];
}

/**
 * Southeast rivers fill from December to April and run low from July to
 * October; the trade winds of the Northeast blow hardest from July to
 * November ("safra dos ventos"). The two shapes complement each other.
 */
export const PLANTS: PlantType[] = [
  {
    id: 'hidro',
    label: 'Hidrelétrica com reservatório',
    capacityFactor: 0.5,
    // The reservoir smooths the river: output varies less than the inflow.
    profile: [1.15, 1.2, 1.2, 1.1, 1.0, 0.95, 0.9, 0.85, 0.85, 0.9, 0.95, 1.05],
  },
  {
    id: 'pch',
    label: 'Pequena central a fio d’água',
    capacityFactor: 0.55,
    profile: [1.5, 1.55, 1.45, 1.2, 0.95, 0.8, 0.7, 0.6, 0.55, 0.65, 0.85, 1.2],
  },
  {
    id: 'eolica-ne',
    label: 'Eólica no Nordeste',
    capacityFactor: 0.45,
    profile: [0.75, 0.62, 0.55, 0.55, 0.75, 0.95, 1.15, 1.35, 1.45, 1.4, 1.25, 0.95],
  },
  {
    id: 'eolica-sul',
    label: 'Eólica no Sul',
    capacityFactor: 0.33,
    profile: [0.95, 0.9, 0.9, 0.95, 1.0, 1.0, 1.05, 1.1, 1.15, 1.1, 1.0, 0.95],
  },
  {
    id: 'solar',
    label: 'Solar fotovoltaica',
    capacityFactor: 0.23,
    profile: [1.05, 1.05, 1.0, 0.95, 0.9, 0.85, 0.9, 1.0, 1.05, 1.1, 1.05, 1.05],
  },
];

export const findPlant = (id: PlantId) => PLANTS.find((p) => p.id === id)!;

/** Energy in a year (MWh) of a plant of `mw` megawatts. */
export function annualEnergy(mw: number, capacityFactor: number): number {
  return mw * YEAR_HOURS * capacityFactor;
}

/** Capacity factor from the energy of a year (MWh) and the power (MW). */
export function capacityFactorOf(mwh: number, mw: number): number {
  return mwh / (mw * YEAR_HOURS);
}

/** Energy of each month (MWh): the year's energy split along the profile. */
export function monthlyEnergy(mw: number, plant: PlantType): number[] {
  const total = annualEnergy(mw, plant.capacityFactor);
  const sum = plant.profile.reduce((a, b) => a + b, 0);
  return plant.profile.map((p) => (total * p) / sum);
}

/** Homes a yearly energy (MWh) supplies at HOME_KWH_MONTH each. */
export function homesSupplied(mwh: number): number {
  return (mwh * 1000) / (HOME_KWH_MONTH * 12);
}

// --- 33.2: the power of water --------------------------------------------

/** Power of falling water (W): P = ρ·g·Q·H·η. */
export function hydroPower(flow: number, head: number, efficiency = 1): number {
  return WATER_DENSITY * G * flow * head * efficiency;
}

/** Friction factor of a steel penstock, a typical value. */
export const PIPE_FRICTION = 0.015;

/** Water speed in a round pipe (m/s). */
export function pipeVelocity(flow: number, diameter: number): number {
  return flow / ((Math.PI * diameter * diameter) / 4);
}

/** Head lost to friction in a penstock (m), Darcy–Weisbach. */
export function headLoss(flow: number, length: number, diameter: number, f = PIPE_FRICTION) {
  const v = pipeVelocity(flow, diameter);
  return (f * (length / diameter) * v * v) / (2 * G);
}

export interface HydroPlant {
  /** Gross head: from the reservoir level to the turbine (m). */
  head: number;
  /** Flow (m³/s). */
  flow: number;
  /** Penstock length (m) and inner diameter (m). */
  length: number;
  diameter: number;
  /** Turbine and generator efficiencies. */
  turbine?: number;
  generator?: number;
}

export interface HydroResult {
  velocity: number;
  loss: number;
  netHead: number;
  /** Power in the water at the gross head (W). */
  grossPower: number;
  /** Electric power out of the generator (W). */
  power: number;
  /** Overall efficiency, from gross water power to electricity. */
  efficiency: number;
}

export function hydroPlant(p: HydroPlant): HydroResult {
  const turbine = p.turbine ?? 0.92;
  const generator = p.generator ?? 0.97;
  const velocity = pipeVelocity(p.flow, p.diameter);
  const loss = headLoss(p.flow, p.length, p.diameter);
  const netHead = Math.max(p.head - loss, 0);
  const grossPower = hydroPower(p.flow, p.head);
  const power = hydroPower(p.flow, netHead, turbine * generator);
  return {
    velocity,
    loss,
    netHead,
    grossPower,
    power,
    efficiency: grossPower > 0 ? power / grossPower : 0,
  };
}

/** Energy stored in a volume of water (m³) at a head (m), in MWh, at an efficiency. */
export function storedEnergy(volume: number, head: number, efficiency = 1): number {
  return (WATER_DENSITY * G * volume * head * efficiency) / 3.6e9;
}

// --- 33.3: choosing the turbine ------------------------------------------

export type TurbineId = 'pelton' | 'francis' | 'kaplan' | 'bulbo' | 'fluxo-cruzado';

export interface Turbine {
  id: TurbineId;
  label: string;
  /** Specific speed the machine is designed around (metric, kW). */
  ns: number;
  note: string;
}

export const TURBINES: Record<TurbineId, Turbine> = {
  pelton: {
    id: 'pelton',
    label: 'Pelton',
    ns: 20,
    note: 'Jatos de água batem em conchas na borda de uma roda. Para quedas altas e pouca água.',
  },
  francis: {
    id: 'francis',
    label: 'Francis',
    ns: 210,
    note: 'A água entra pela caixa espiral, passa pelas palhetas e gira o rotor de pás curvas. A turbina da maioria das grandes usinas.',
  },
  kaplan: {
    id: 'kaplan',
    label: 'Kaplan',
    ns: 600,
    note: 'Uma hélice de pás que mudam de ângulo. Para quedas baixas e muita água.',
  },
  bulbo: {
    id: 'bulbo',
    label: 'Bulbo',
    ns: 800,
    note: 'Uma Kaplan deitada, com o gerador dentro de um bulbo no meio do fluxo. Para rios largos e quedas muito baixas.',
  },
  'fluxo-cruzado': {
    id: 'fluxo-cruzado',
    label: 'Fluxo cruzado',
    ns: 80,
    note: 'Um tambor de lâminas que a água atravessa duas vezes. Simples de fabricar, comum em microcentrais.',
  },
};

/** Which turbine suits a head (m), a flow (m³/s) and the resulting power (W). */
export function chooseTurbine(head: number, flow: number, power: number): TurbineId {
  if (power < 100e3) return head >= 30 ? 'pelton' : head >= 5 ? 'fluxo-cruzado' : 'kaplan';
  if (head >= 250 || (head >= 100 && flow < 2)) return 'pelton';
  if (head < 20 && flow >= 50) return 'bulbo';
  if (head < 40) return 'kaplan';
  return 'francis';
}

/** Specific speed (metric, P in kW): n·√P / H^(5/4). */
export function specificSpeed(rpm: number, power: number, head: number): number {
  return (rpm * Math.sqrt(power / 1000)) / head ** 1.25;
}

/** Synchronous speed (rpm) of a generator with `poles` poles: n = 120·f/p. */
export function syncSpeed(poles: number, f = 60): number {
  return (120 * f) / poles;
}

/**
 * Pole count that puts the turbine near its design specific speed: the
 * speed it wants, rounded to a synchronous speed (an even number of poles).
 */
export function polesFor(turbine: TurbineId, power: number, head: number, f = 60): number {
  const target = (TURBINES[turbine].ns * head ** 1.25) / Math.sqrt(power / 1000);
  const p = Math.round((120 * f) / target / 2) * 2;
  return Math.max(p, 2);
}
