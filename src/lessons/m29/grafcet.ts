/*
 * Lesson 29.5: a drilling station described in GRAFCET and translated into
 * Ladder with one memory bit per step (set the next step, reset the current
 * one). The program runs on the Ladder evaluator of module 19; the station
 * (clamp cylinder A, drill feed cylinder B, drill motor) is simulated here.
 */
import { build, nc, no, par, reset, rung, ser, set, coil, type Bits } from '../m19/ladder/program';

export const STEPS = [
  { id: 0, bit: 'M0', label: 'Espera', action: 'Nenhuma: a estação está parada' },
  { id: 1, bit: 'M1', label: 'Prende a peça', action: 'Y1: avança o cilindro A' },
  { id: 2, bit: 'M2', label: 'Desce furando', action: 'Y1, Y2 e motor da furadeira' },
  { id: 3, bit: 'M3', label: 'Sobe a furadeira', action: 'Y1 e motor da furadeira' },
  { id: 4, bit: 'M4', label: 'Solta a peça', action: 'Nenhuma: o cilindro A volta pela mola' },
] as const;

/** Transition after each step: the condition, in words and in tags. */
export const TRANSITIONS = [
  {
    from: 0,
    to: 1,
    label: 'Partida · peça presente · A recuado · B em cima',
    tags: ['I0', 'I1', 'I3', 'I5'],
  },
  { from: 1, to: 2, label: 'A avançado (peça presa)', tags: ['I2'] },
  { from: 2, to: 3, label: 'B embaixo (furo pronto)', tags: ['I4'] },
  { from: 3, to: 4, label: 'B em cima', tags: ['I5'] },
  { from: 4, to: 0, label: 'A recuado', tags: ['I3'] },
] as const;

export const SYMBOLS: Record<string, string> = {
  I0: 'Partida',
  I1: 'Peça',
  I2: 'A+',
  I3: 'A−',
  I4: 'B+',
  I5: 'B−',
  Q0: 'Y1',
  Q1: 'Y2',
  Q2: 'Furadeira',
  M0: 'Etapa 0',
  M1: 'Etapa 1',
  M2: 'Etapa 2',
  M3: 'Etapa 3',
  M4: 'Etapa 4',
};

export const PROGRAM = build(
  // No step active (the first scan): activate the initial step.
  rung(ser(nc('M1'), nc('M2'), nc('M3'), nc('M4')), set('M0')),
  rung(ser(no('M0'), no('I0'), no('I1'), no('I3'), no('I5')), set('M1'), reset('M0')),
  rung(ser(no('M1'), no('I2')), set('M2'), reset('M1')),
  rung(ser(no('M2'), no('I4')), set('M3'), reset('M2')),
  rung(ser(no('M3'), no('I5')), set('M4'), reset('M3')),
  rung(ser(no('M4'), no('I3')), set('M0'), reset('M4')),
  // Actions: each output written once, from the steps that need it.
  rung(par(no('M1'), no('M2'), no('M3')), coil('Q0')),
  rung(no('M2'), coil('Q1')),
  rung(par(no('M2'), no('M3')), coil('Q2')),
);

export type StationFault = 'nenhum' | 'sensor-b-embaixo' | 'bobina-y1';

export const STATION_FAULTS: { id: StationFault; label: string }[] = [
  { id: 'nenhum', label: 'Estação boa' },
  { id: 'sensor-b-embaixo', label: 'Defeito 1' },
  { id: 'bobina-y1', label: 'Defeito 2' },
];

export const A_STROKE = 25;
export const B_STROKE = 60;
const A_SPEED = 100; // mm/s
const B_SPEED_DOWN = 30; // mm/s: drilling feed
const B_SPEED_UP = 120;

export interface Station {
  a: number;
  b: number;
  drilled: boolean;
  /** Drill spindle angle (degrees), for the drawing. */
  spin: number;
}

export const initialStation = (): Station => ({ a: 0, b: 0, drilled: false, spin: 0 });

const approach = (x: number, target: number, up: number, down: number, dtMs: number) =>
  target > x
    ? Math.min(target, x + (up * dtMs) / 1000)
    : Math.max(target, x - (down * dtMs) / 1000);

/** The station wired to the PLC. `I0` (button) and `I1` (part) come from the student. */
export function stationWorld(fault: StationFault) {
  return {
    initial: initialStation,
    read(active: ReadonlySet<string>, s: Station): Bits {
      return {
        I0: active.has('I0'),
        I1: active.has('I1'),
        I2: s.a >= A_STROKE - 0.5,
        I3: s.a <= 0.5,
        I4: fault !== 'sensor-b-embaixo' && s.b >= B_STROKE - 0.5,
        I5: s.b <= 0.5,
      };
    },
    step(s: Station, q: Bits, dtMs: number): Station {
      // The scan copies the inputs into the image: I1 off means the part was taken away.
      if (!q.I1) s = { ...s, drilled: false };
      const aTarget = q.Q0 && fault !== 'bobina-y1' ? A_STROKE : 0;
      const a = approach(s.a, aTarget, A_SPEED, A_SPEED, dtMs);
      // The feed cylinder only goes down onto a clamped part.
      const b = approach(s.b, q.Q1 ? B_STROKE : 0, B_SPEED_DOWN, B_SPEED_UP, dtMs);
      return {
        a,
        b,
        drilled: s.drilled || (!!q.Q2 && b >= B_STROKE * 0.6),
        spin: q.Q2 ? (s.spin + 1.8 * dtMs) % 360 : s.spin,
      };
    },
  };
}

/** The active step (the lowest one whose bit is on), or undefined. */
export function activeStep(bits: Bits): number | undefined {
  return STEPS.find((s) => bits[s.bit])?.id;
}

export const FAULT_EXPLANATIONS: Record<Exclude<StationFault, 'nenhum'>, string> = {
  'sensor-b-embaixo':
    'A etapa 2 fica ativa e a transição para a 3 espera B+ (I4), que nunca chega: a furadeira já está no fim do curso, mas o sensor não vê. Sensor magnético fora do lugar ou queimado.',
  'bobina-y1':
    'A etapa 1 fica ativa, a saída Q0 está ligada, mas o cilindro A não se mexe e A+ (I2) não chega. O CLP mandou: o problema está da saída para a frente (fio, bobina da válvula, ar).',
};
