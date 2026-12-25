/**
 * The workshop of lesson 18.10: three appliances, each with one fault and a
 * quote. Prices are made up for the exercise, in the proportions of a real
 * quote; the decision follows the rule of the lesson.
 */
import { APPLIANCES, type ApplianceId, type BenchFault } from './bancada';
import { TV, type CheckFault } from './verificacoes';

export type Decision = 'consertar' | 'tecnico' | 'trocar';

export const DECISIONS: Record<Decision, string> = {
  consertar: 'Consertar na bancada',
  tecnico: 'Encaminhar a um técnico habilitado',
  trocar: 'Não consertar: descartar e trocar',
};

export interface Quote {
  /** Parts and labour (R$). */
  repair: number;
  /** A similar new appliance (R$). */
  replace: number;
  /** The job needs a licence or tools beyond this bench. */
  specialist?: boolean;
}

/** Worth repairing up to half the price of a new one. */
export const LIMIT = 0.5;

export function decide(q: Quote): Decision {
  if (q.repair > q.replace * LIMIT) return 'trocar';
  return q.specialist ? 'tecnico' : 'consertar';
}

export interface Job {
  id: string;
  name: string;
  quotes: Record<string, Quote>;
}

const blender = 180;
const fridge = 2600;
const tv = 1600;

export const JOBS: [Job, Job, Job] = [
  {
    id: 'liquidificador',
    name: 'Liquidificador',
    quotes: {
      escovas: { repair: 45, replace: blender },
      chave: { repair: 60, replace: blender },
      fusivel: { repair: 40, replace: blender },
      campo: { repair: 140, replace: blender },
      mancal: { repair: 55, replace: blender },
    },
  },
  {
    id: 'compressor',
    name: 'Geladeira',
    quotes: {
      rele: { repair: 120, replace: fridge },
      protetor: { repair: 110, replace: fridge },
      termostato: { repair: 220, replace: fridge },
      marcha: { repair: 1100, replace: fridge, specialist: true },
      fuga: { repair: 1100, replace: fridge, specialist: true },
      travado: { repair: 1100, replace: fridge, specialist: true },
    },
  },
  {
    id: 'tv',
    name: 'TV de LED',
    quotes: {
      led: { repair: 480, replace: tv, specialist: true },
      capacitor: { repair: 130, replace: tv },
      mosfet: { repair: 380, replace: tv, specialist: true },
      placa: { repair: 950, replace: tv, specialist: true },
    },
  },
];

/** The fault of job `index` in round `round`; the three do not advance in step. */
export function jobFault(index: number, round: number): BenchFault | CheckFault {
  const job = JOBS[index]!;
  const list = job.id === 'tv' ? TV.faults : APPLIANCES[job.id as ApplianceId].faults;
  return list[(index + round) % list.length]!;
}
