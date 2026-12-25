/**
 * Lesson 27.8: removing a part from a phone board with hot air. A first
 * order thermal model: the air reaching the part is cooler the farther the
 * nozzle, the part follows it with a time constant that grows with its
 * thermal mass, and a preheater under the board starts everything warmer.
 * The numbers are typical, chosen so the outcomes match what repair
 * technicians describe; the lesson says so.
 */

export type PartId = 'c0201' | 'c0402' | 'qfn' | 'bga';

export interface PartSpec {
  label: string;
  /** Thermal time constant without preheat (s). */
  tau: number;
  /** Blown away by strong air. */
  light: boolean;
}

export const PARTS: Record<PartId, PartSpec> = {
  c0201: { label: 'Capacitor 0201 (0,6 × 0,3 mm)', tau: 1.5, light: true },
  c0402: { label: 'Capacitor 0402 (1,0 × 0,5 mm)', tau: 2.5, light: true },
  qfn: { label: 'CI QFN de 4 × 4 mm (carregador)', tau: 12, light: false },
  bga: { label: 'CI BGA de 7 × 7 mm (PMIC), sob blindagem retirada', tau: 32, light: false },
};

/** Lead-free solder of phone boards (SAC305) melts here (°C). */
export const LIQUIDUS = 217;
/** Above this for long, pads lift and the board blisters (°C). */
export const BOARD_LIMIT = 300;
/** Plastic of a board-to-board connector nearby softens here (°C). */
export const PLASTIC_LIMIT = 230;
export const AMBIENT = 25;
export const PREHEAT = 120;

export interface Settings {
  part: PartId;
  /** Station set point (°C). */
  temp: number;
  /** Air flow, 1 to 10 on the station's scale. */
  flow: number;
  /** Nozzle to board (mm). */
  distance: number;
  flux: boolean;
  preheat: boolean;
  kapton: boolean;
}

/** Air temperature at the board (°C). */
export function airAtBoard(s: Settings): number {
  const reach = Math.exp(-s.distance / 40) * (0.75 + 0.03 * s.flow);
  return AMBIENT + (s.temp - AMBIENT) * Math.min(1, reach);
}

/** Temperatures (°C) of the part, of the solder under it and of the plastic connector nearby, `t` s after the air starts. */
export function temperatures(s: Settings, t: number): { part: number; neighbour: number } {
  const base = s.preheat ? PREHEAT : AMBIENT;
  const air = airAtBoard(s);
  // A preheated board has less to gain, so a big part gets there sooner.
  const tau = PARTS[s.part].tau * (s.preheat ? 0.6 : 1);
  const part = base + (air - base) * (1 - Math.exp(-t / tau));
  // The connector is 3 mm away: it sees part of the air, less under tape.
  const spill = s.kapton ? 0.3 : 0.75;
  const nAir = base + (air - base) * spill;
  const neighbour = base + (nAir - base) * (1 - Math.exp(-t / 6));
  return { part, neighbour };
}

/** Solder melts here; without flux the oxide needs more heat to let go. */
export function meltPoint(s: Settings): number {
  return LIQUIDUS + (s.flux ? 0 : 25);
}

export type Problem = 'voou' | 'placa' | 'conector' | 'arrancou' | 'sem-fluxo';

export const PROBLEMS: Record<Problem, string> = {
  voou: 'Ar forte demais: a peça e as vizinhas minúsculas voaram para longe. Para peças 0402 e 0201, ar fraco.',
  placa:
    'A peça passou de 300 °C: a ilha pode descolar, a placa pode empolar e o CI pode se danificar. Menos temperatura ou mais distância.',
  conector:
    'O conector de plástico ao lado passou do limite e deformou. Proteja os vizinhos com fita kapton ou alumínio.',
  arrancou:
    'Você puxou antes de a solda derreter: a peça saiu levando a ilha da placa junto. Espere a solda brilhar e a peça se mexer sozinha ao toque.',
  'sem-fluxo':
    'Sem fluxo, a solda oxidada demora mais e pede mais calor. Passe fluxo antes de aquecer.',
};

export interface Outcome {
  ok: boolean;
  problems: Problem[];
}

/** What happened when the student pulled the part at `t` (s). */
export function pull(s: Settings, t: number, peak: { part: number; neighbour: number }): Outcome {
  const problems: Problem[] = [];
  const now = temperatures(s, t);
  if (PARTS[s.part].light && s.flow >= 7) problems.push('voou');
  if (peak.part > BOARD_LIMIT) problems.push('placa');
  if (peak.neighbour > PLASTIC_LIMIT) problems.push('conector');
  if (!problems.includes('voou') && now.part < meltPoint(s)) problems.push('arrancou');
  if (!s.flux && problems.length) problems.push('sem-fluxo');
  return { ok: problems.length === 0, problems };
}
