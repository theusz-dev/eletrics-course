/*
 * Lesson 29.10: the sorting conveyor of the workshop. Parts enter one by one;
 * an optical sensor sees each part, an inductive sensor says whether it is
 * metal, an encoder tracks it along the belt, and a cylinder pushes the
 * plastic ones into their bin at the ejector. Metal goes to the end of the
 * belt. One defect at a time, chosen by the widget. Pure: time comes in as
 * `dt` (s).
 */

export type Material = 'metal' | 'plastico';

export type Fault =
  'nenhum' | 'encoder-patinando' | 'indutivo-npn' | 'bobina-aberta' | 'ar-baixo' | 'optico-sujo';

export const FAULTS: Exclude<Fault, 'nenhum'>[] = [
  'encoder-patinando',
  'indutivo-npn',
  'bobina-aberta',
  'ar-baixo',
  'optico-sujo',
];

/** Belt speed at 45 Hz (mm/s). */
export const BELT_SPEED = 300;
/** Encoder on a 200 mm roller, 1.000 pulses per turn: 0,2 mm per pulse. */
export const MM_PER_COUNT = 0.2;
/** Positions along the belt (mm). */
export const OPTICAL_AT = 0;
export const INDUCTIVE_AT = 120;
export const EJECTOR_AT = 520;
export const BELT_END = 800;
export const PART_LENGTH = 50;
/** Distance between parts at the infeed (mm). */
export const PITCH = 220;
/** Time Y1 stays on for each push (s). */
export const PUSH_TIME = 0.2;
/** The pusher plate covers ±35 mm around the ejector axis. */
const PLATE = 35;

/** A fixed, mixed sequence, so every run is comparable. */
export const SEQUENCE: Material[] = 'MPPMPMMPPMPMPPMM'
  .split('')
  .map((c) => (c === 'M' ? 'metal' : 'plastico'));

export interface Part {
  id: number;
  material: Material;
  /** Position of the leading edge (mm). */
  x: number;
  /** Where it ended: bin of metal (end of belt) or of plastic (ejected). */
  bin?: 'metal' | 'plastico';
}

export interface Track {
  /** Encoder count when the optical sensor saw the leading edge. */
  start: number;
  metal: boolean;
  pushed: boolean;
}

export interface Line {
  t: number;
  parts: Part[];
  /** Parts fed so far. */
  fed: number;
  /** Encoder count (what the PLC reads). */
  count: number;
  /** Fractional count kept between steps. */
  countFrac: number;
  tracks: Track[];
  /** Time left on the push (s). */
  push: number;
  /** Cylinder rod travel, 0 to 1. */
  rod: number;
  lastOptical: boolean;
  /** Parts the optical sensor counted. */
  seen: number;
}

export const initialLine = (): Line => ({
  t: 0,
  parts: [],
  fed: 0,
  count: 0,
  countFrac: 0,
  tracks: [],
  push: 0,
  rod: 0,
  lastOptical: false,
  seen: 0,
});

const covers = (p: Part, at: number) => p.x >= at && p.x - PART_LENGTH < at;

/** What the sensors themselves see (their own LEDs), and what reaches the PLC. */
export function io(line: Line, fault: Fault) {
  const atOptical = line.parts.some((p) => !p.bin && covers(p, OPTICAL_AT));
  const metalAtInductive = line.parts.some(
    (p) => !p.bin && p.material === 'metal' && covers(p, INDUCTIVE_AT),
  );
  // The dirty lens loses every third part.
  const opticalSees =
    atOptical &&
    !(fault === 'optico-sujo' && line.parts.some((p) => covers(p, OPTICAL_AT) && p.id % 3 === 2));
  return {
    sensorLeds: { optical: opticalSees, inductive: metalAtInductive },
    inputs: {
      I0: opticalSees,
      // An NPN sensor on a PNP (sourcing) input: the input never sees 24 V.
      I1: fault === 'indutivo-npn' ? false : metalAtInductive,
      I2: line.rod < 0.05,
      I3: line.rod > 0.95,
    },
    outputs: { Q0: true, Q1: line.push > 0 },
  };
}

export function stepLine(line: Line, fault: Fault, dt: number, total = SEQUENCE.length): Line {
  const move = BELT_SPEED * dt;
  let fed = line.fed;
  const parts = line.parts.map((p) => (p.bin ? p : { ...p, x: p.x + move }));
  // Feed the next part when the last one has moved a pitch away.
  const last = parts[parts.length - 1];
  if (fed < total && (!last || last.x >= PITCH - 200)) {
    parts.push({ id: fed, material: SEQUENCE[fed % SEQUENCE.length]!, x: -200 });
    fed++;
  }
  // Encoder: a slipping wheel gives 80 % of the counts.
  const exact = line.countFrac + (move / MM_PER_COUNT) * (fault === 'encoder-patinando' ? 0.8 : 1);
  const count = line.count + Math.floor(exact);
  const countFrac = exact - Math.floor(exact);

  const next: Line = { ...line, t: line.t + dt, parts, fed, count, countFrac };
  const { inputs } = io(next, fault);

  // PLC: new part at the optical sensor (rising edge).
  const tracks = next.tracks.map((tr) => ({ ...tr }));
  let seen = line.seen;
  if (inputs.I0 && !line.lastOptical) {
    tracks.push({ start: count, metal: false, pushed: false });
    seen++;
  }
  // Mark metal while the part is between the inductive sensor and the ejector.
  for (const tr of tracks) {
    const travel = (count - tr.start) * MM_PER_COUNT;
    if (inputs.I1 && travel >= INDUCTIVE_AT - 10 && travel <= INDUCTIVE_AT + PART_LENGTH + 10)
      tr.metal = true;
  }
  let push = Math.max(0, line.push - dt);
  // Push when the tracked part's centre reaches the ejector.
  for (const tr of tracks) {
    const travel = (count - tr.start) * MM_PER_COUNT;
    if (!tr.pushed && travel >= EJECTOR_AT + PART_LENGTH / 2) {
      tr.pushed = true;
      if (!tr.metal) push = PUSH_TIME;
    }
  }
  const alive = tracks.filter((tr) => (count - tr.start) * MM_PER_COUNT < BELT_END + 200);

  // Cylinder: 60 ms to full stroke at 6 bar, 250 ms with low air.
  const stroke = fault === 'ar-baixo' ? 0.25 : 0.06;
  const coil = push > 0 && fault !== 'bobina-aberta';
  const rod = coil ? Math.min(1, line.rod + dt / stroke) : Math.max(0, line.rod - dt / 0.08);

  // The plate pushes a part that is in front of it once the rod is out.
  const placed = parts.map((p) => {
    if (p.bin) return p;
    if (rod > 0.6 && Math.abs(p.x - PART_LENGTH / 2 - EJECTOR_AT) <= PLATE)
      return { ...p, bin: 'plastico' as const };
    if (p.x - PART_LENGTH >= BELT_END) return { ...p, bin: 'metal' as const };
    return p;
  });

  return { ...next, parts: placed, tracks: alive, push, rod, lastOptical: inputs.I0, seen };
}

/** Runs the whole sequence and returns how the parts were sorted. */
export function runAll(fault: Fault, total = SEQUENCE.length) {
  let line = initialLine();
  for (let i = 0; i < 20000 && line.parts.filter((p) => p.bin).length < total; i++)
    line = stepLine(line, fault, 0.005, total);
  return tally(line);
}

export function tally(line: Line) {
  const done = line.parts.filter((p) => p.bin);
  return {
    done: done.length,
    right: done.filter((p) => p.bin === p.material).length,
    plasticInMetal: done.filter((p) => p.material === 'plastico' && p.bin === 'metal').length,
    metalInPlastic: done.filter((p) => p.material === 'metal' && p.bin === 'plastico').length,
  };
}

/* ---------- Diagnosis: what each test shows with each defect ---------- */

export interface Test {
  id: string;
  label: string;
  result: Record<Fault, string>;
}

const same = (text: string, except: Partial<Record<Fault, string>>): Record<Fault, string> => ({
  nenhum: text,
  'encoder-patinando': text,
  'indutivo-npn': text,
  'bobina-aberta': text,
  'ar-baixo': text,
  'optico-sujo': text,
  ...except,
});

export const TESTS: Test[] = [
  {
    id: 'leds-indutivo',
    label: 'Comparar o LED do sensor indutivo com o LED da entrada I1 do CLP',
    result: same('Os dois acendem juntos quando passa uma peça de metal.', {
      'indutivo-npn':
        'O LED do sensor acende em cada peça de metal, mas o LED da entrada I1 nunca acende.',
    }),
  },
  {
    id: 'leds-optico',
    label: 'Contar as peças no LED da entrada I0 e comparar com as que passaram',
    result: same('Uma piscada por peça: as contas batem.', {
      'optico-sujo':
        'De cada três peças, uma passa sem o LED piscar. A lente do sensor está com uma película de pó e óleo.',
    }),
  },
  {
    id: 'bobina',
    label: 'Medir a tensão na bobina da válvula quando Q1 acende',
    result: same('24 V na bobina durante cada empurrão; o LED do conector da válvula acende.', {
      'bobina-aberta':
        '24 V chegam ao conector e o LED dele acende, mas a bobina medida sem o conector dá resistência infinita: está aberta.',
    }),
  },
  {
    id: 'manometro',
    label: 'Ler o manômetro da unidade de preparação de ar',
    result: same('6 bar, estável durante os empurrões.', {
      'ar-baixo':
        '2 bar, e cai mais a cada empurrão. O regulador está fechado ou o filtro, entupido.',
    }),
  },
  {
    id: 'encoder',
    label: 'Mover a esteira 220 mm com régua e ler quanto o encoder contou',
    result: same('1.100 contagens: 220 mm ÷ 0,2 mm por contagem. Certo.', {
      'encoder-patinando':
        'Só 880 contagens, e o número muda a cada tentativa. A roda do encoder está patinando na correia (mola de pressão fraca).',
    }),
  },
];

export const FAULT_LABELS: Record<Exclude<Fault, 'nenhum'>, string> = {
  'encoder-patinando': 'A roda do encoder está patinando',
  'indutivo-npn': 'O sensor indutivo é NPN numa entrada PNP',
  'bobina-aberta': 'A bobina da válvula do cilindro está aberta',
  'ar-baixo': 'A pressão de ar está baixa',
  'optico-sujo': 'A lente do sensor óptico está suja',
};
