/**
 * Lesson 17.5: pick the blade fuse for each circuit of a car. The fuse must
 * carry the normal load with margin (25 % over the load current, the usual
 * rule for loads that run for a long time) and must blow before the wire
 * overheats: it can never be larger than what the wire takes. Colours as in
 * the ISO 8820 blade fuses (the same table as the `fuse-blade` 3D part).
 */
export const NOMINAL_V = 12;
export const MARGIN = 1.25;

export const BLADES = [
  { amps: 5, color: '#c9a77a', name: 'bege' },
  { amps: 7.5, color: '#7a4a24', name: 'marrom' },
  { amps: 10, color: '#d8241c', name: 'vermelho' },
  { amps: 15, color: '#1f5fd0', name: 'azul' },
  { amps: 20, color: '#f2c40f', name: 'amarelo' },
  { amps: 25, color: '#e8e8e4', name: 'transparente' },
  { amps: 30, color: '#3a9a4a', name: 'verde' },
] as const;

export interface CarCircuit {
  id: string;
  name: string;
  /** The load as the student reads it. */
  load: string;
  watts: number;
  /** Cross-section of the wire, mm². */
  wire: number;
  /** Largest fuse that still protects this wire, A. */
  wireMax: number;
}

export const CIRCUITS: CarCircuit[] = [
  {
    id: 'farol',
    name: 'Faróis baixos',
    load: '2 lâmpadas de 55 W',
    watts: 110,
    wire: 1.5,
    wireMax: 20,
  },
  {
    id: 'lanternas',
    name: 'Lanternas e luz da placa',
    load: '6 lâmpadas de 5 W',
    watts: 30,
    wire: 0.5,
    wireMax: 7.5,
  },
  { id: 'buzina', name: 'Buzina', load: '2 buzinas de 42 W', watts: 84, wire: 1, wireMax: 15 },
  {
    id: 'ventoinha',
    name: 'Ventoinha do radiador',
    load: 'Motor de 180 W',
    watts: 180,
    wire: 2.5,
    wireMax: 30,
  },
  {
    id: 'tomada',
    name: 'Tomada 12 V do painel',
    load: 'Até 120 W',
    watts: 120,
    wire: 1.5,
    wireMax: 20,
  },
];

export type Verdict = 'pequeno' | 'certo' | 'folgado' | 'perigoso';

export const loadCurrent = (c: CarCircuit) => c.watts / NOMINAL_V;

/** The right fuse: the smallest standard size with the margin over the load. */
export function rightFuse(c: CarCircuit): number {
  const need = loadCurrent(c) * MARGIN;
  return BLADES.find((b) => b.amps >= need - 1e-9)!.amps;
}

export function judge(c: CarCircuit, amps: number): Verdict {
  if (amps > c.wireMax) return 'perigoso';
  const right = rightFuse(c);
  if (amps < right) return 'pequeno';
  return amps === right ? 'certo' : 'folgado';
}
