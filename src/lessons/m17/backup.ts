/**
 * Lesson 17.6: plan the backup of a house for a power cut. The student
 * picks what to keep on and for how long; the plan gives the inverter (or
 * nobreak) size, the battery bank and the energy. Typical values, not a
 * datasheet: inverter efficiency 85 %, lead-acid batteries used down to
 * 50 %, Peukert as in lesson 10.3, an inverter takes twice its rating for
 * a motor start, and nobreaks deliver about 60 % of their VA in watts.
 */
import { effectiveCurrent } from '../m10/autonomia';

export const INVERTER_EFF = 0.85;
export const DEPTH = 0.5;
export const BANK_VOLTS = 12;
/** Bank Ah of the battery the plan is built from (12 V stationary). */
export const BATTERY_AH = 105;
export const SURGE_FACTOR = 2;
export const VA_TO_W = 0.6;
export const INVERTER_SIZES = [300, 600, 1000, 1500, 2000, 3000];

export interface Load {
  id: string;
  name: string;
  /** Power while it runs, W. */
  watts: number;
  /** Fraction of the time it runs (a fridge compressor cycles). */
  duty: number;
  /** Power for the first instants of a motor start, W. */
  surge: number;
  /** Has a motor: needs a pure sine wave. */
  motor: boolean;
}

export const LOADS: Load[] = [
  { id: 'modem', name: 'Modem e roteador', watts: 12, duty: 1, surge: 12, motor: false },
  { id: 'luzes', name: '4 lâmpadas LED de 9 W', watts: 36, duty: 1, surge: 36, motor: false },
  { id: 'cameras', name: 'Gravador e 4 câmeras', watts: 35, duty: 1, surge: 35, motor: false },
  { id: 'notebook', name: 'Notebook', watts: 45, duty: 1, surge: 45, motor: false },
  { id: 'tv', name: 'TV e receptor', watts: 90, duty: 1, surge: 90, motor: false },
  {
    id: 'geladeira',
    name: 'Geladeira (compressor liga e desliga)',
    watts: 150,
    duty: 0.4,
    surge: 900,
    motor: true,
  },
  { id: 'bomba', name: 'Bomba d’água de ½ cv', watts: 600, duty: 0.05, surge: 2000, motor: true },
];

export interface BackupPlan {
  /** Everything running at once, W. */
  running: number;
  /** Running plus the worst motor start, W. */
  surge: number;
  /** Average power over the outage, W. */
  average: number;
  /** Energy taken from the bank, Wh. */
  energy: number;
  inverter: number | null;
  nobreakVA: number | null;
  /** Bank capacity needed at 12 V, Ah (Peukert included). */
  bankAh: number;
  batteries: number;
  needsSine: boolean;
}

export function plan(ids: string[], hours: number): BackupPlan {
  const picked = LOADS.filter((l) => ids.includes(l.id));
  const running = picked.reduce((s, l) => s + l.watts, 0);
  const worstStart = picked.reduce((m, l) => Math.max(m, l.surge - l.watts), 0);
  const surge = running + worstStart;
  const average = picked.reduce((s, l) => s + l.watts * l.duty, 0);
  const energy = average * hours;
  const need = Math.max(running * 1.25, surge / SURGE_FACTOR);
  const inverter = INVERTER_SIZES.find((s) => s >= need) ?? null;
  const nobreakVA = inverter === null ? null : Math.ceil(inverter / VA_TO_W / 100) * 100;
  // Battery current while feeding the average load, then the bank that
  // gives `hours` at that rate without passing the allowed depth.
  const amps = average / (BANK_VOLTS * INVERTER_EFF);
  let batteries = 0;
  let bankAh = 0;
  if (amps > 0 && hours > 0) {
    batteries = 1;
    const enough = (n: number) =>
      (n * BATTERY_AH * DEPTH) / effectiveCurrent(amps, n * BATTERY_AH) >= hours;
    while (!enough(batteries) && batteries < 40) batteries += 1;
    bankAh = (amps * hours) / DEPTH;
  }
  return {
    running,
    surge,
    average,
    energy,
    inverter,
    nobreakVA,
    bankAh,
    batteries,
    needsSine: picked.some((l) => l.motor),
  };
}
