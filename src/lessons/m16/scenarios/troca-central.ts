/**
 * Wiring scenario "m16/troca-central" (lesson 16.7): the old central is out,
 * the wires hang with masking tape labels written with the old central's
 * names (C, A and F, as on many boards), and the student wires the new CD-1.
 *
 * The board follows lesson 16.3: F goes through the fuse and the TRIAC to the
 * relays, K1 takes it to ABRE and K2 to FECHA; N is tied to COM inside; each
 * CAP is tied to ABRE or FECHA. `evaluate` turns the terminals into those
 * internal nets and says what happens on the first command, with the gate
 * stopped half open. Pure, so it is unit tested.
 */

export type TerminalId = 'F' | 'N' | 'T' | 'COM' | 'ABRE' | 'FECHA' | 'CAP1' | 'CAP2';
export type WireId =
  'fase' | 'neutro' | 'terraRede' | 'C' | 'A' | 'Fm' | 'terraMotor' | 'cap1' | 'cap2';

export interface Terminal {
  id: TerminalId;
  label: string;
  /** Spoken name. */
  name: string;
  /** Wires it takes (the earth terminal takes two). */
  holds: number;
}

/** In the order of the CD-1 terminal strip. */
export const TERMINALS: Terminal[] = [
  { id: 'F', label: 'F', name: 'F (fase da rede)', holds: 1 },
  { id: 'N', label: 'N', name: 'N (neutro da rede)', holds: 1 },
  { id: 'T', label: '⏚', name: 'terra', holds: 2 },
  { id: 'COM', label: 'COM', name: 'COM (comum do motor)', holds: 1 },
  { id: 'ABRE', label: 'ABRE', name: 'ABRE', holds: 1 },
  { id: 'FECHA', label: 'FECHA', name: 'FECHA', holds: 1 },
  { id: 'CAP1', label: 'CAP', name: 'CAP (primeiro)', holds: 1 },
  { id: 'CAP2', label: 'CAP', name: 'CAP (segundo)', holds: 1 },
];

export type Group = 'rede' | 'motor' | 'capacitor';

export interface Wire {
  id: WireId;
  group: Group;
  /** Masking tape or description on the loose end. */
  tag: string;
  name: string;
  color: string;
  /** Second color for the green and yellow earth stripe. */
  stripe?: string;
  /** Where it goes on the CD-1 (a set: ABRE and FECHA depend on the test). */
  goes: TerminalId[];
}

export const WIRES: Wire[] = [
  { id: 'fase', group: 'rede', tag: 'F', name: 'fase da rede', color: '#1f2328', goes: ['F'] },
  { id: 'neutro', group: 'rede', tag: 'N', name: 'neutro da rede', color: '#1e5bb8', goes: ['N'] },
  {
    id: 'terraRede',
    group: 'rede',
    tag: '⏚',
    name: 'terra da rede',
    color: '#2e8b3a',
    stripe: '#e7c414',
    goes: ['T'],
  },
  { id: 'C', group: 'motor', tag: 'C', name: 'fio C do motor', color: '#f2f2ee', goes: ['COM'] },
  {
    id: 'A',
    group: 'motor',
    tag: 'A',
    name: 'fio A do motor',
    color: '#8a5a32',
    goes: ['ABRE', 'FECHA'],
  },
  {
    id: 'Fm',
    group: 'motor',
    tag: 'F',
    name: 'fio F do motor',
    color: '#8a9099',
    goes: ['ABRE', 'FECHA'],
  },
  {
    id: 'terraMotor',
    group: 'motor',
    tag: '⏚',
    name: 'terra do motor',
    color: '#2e8b3a',
    stripe: '#e7c414',
    goes: ['T'],
  },
  {
    id: 'cap1',
    group: 'capacitor',
    tag: '',
    name: 'primeiro fio do capacitor',
    color: '#c9ccd1',
    goes: ['CAP1', 'CAP2'],
  },
  {
    id: 'cap2',
    group: 'capacitor',
    tag: '',
    name: 'segundo fio do capacitor',
    color: '#c9ccd1',
    goes: ['CAP1', 'CAP2'],
  },
];

export const wireById = (id: WireId) => WIRES.find((w) => w.id === id)!;
export const terminalById = (id: TerminalId) => TERMINALS.find((t) => t.id === id)!;

export interface Connection {
  terminal: TerminalId;
  /** Order in which it was made, to check "terra primeiro, rede por último". */
  seq: number;
}

export type Wiring = Partial<Record<WireId, Connection>>;

export function wiresOn(wiring: Wiring, terminal: TerminalId): WireId[] {
  return (Object.keys(wiring) as WireId[]).filter((w) => wiring[w]?.terminal === terminal);
}

export function canConnect(wiring: Wiring, wire: WireId, terminal: TerminalId): boolean {
  const others = wiresOn(wiring, terminal).filter((w) => w !== wire);
  return others.length < terminalById(terminal).holds;
}

/** Internal nets of the CD-1 (lesson 16.3). */
type Net = 'linha' | 'comum' | 'saidaAbre' | 'saidaFecha' | 'terra';
const NET: Record<TerminalId, Net> = {
  F: 'linha',
  N: 'comum',
  COM: 'comum',
  ABRE: 'saidaAbre',
  CAP1: 'saidaAbre',
  FECHA: 'saidaFecha',
  CAP2: 'saidaFecha',
  T: 'terra',
};

export type Outcome =
  | 'abre'
  | 'fecha'
  | 'sem-energia'
  | 'curto-terra'
  | 'curto'
  | 'fase-direta'
  | 'fusivel'
  | 'zumbe'
  | 'parado';

export interface Check {
  ok: boolean;
  text: string;
}

export interface Result {
  outcome: Outcome;
  /** Gate movement shown on the first command. */
  motion: 'abrindo' | 'fechando' | 'parado';
  /** LED REDE lit. */
  powered: boolean;
  title: string;
  text: string;
  checks: Check[];
  /** Everything right: the gate opened and every check passed. */
  done: boolean;
}

const OUTPUT = (inv: boolean): Net => (inv ? 'saidaFecha' : 'saidaAbre');

/** What happens when the breaker goes on and the first command is given. */
export function evaluate(wiring: Wiring, inv = false): Result {
  const net = (w: WireId): Net | null => {
    const c = wiring[w];
    return c ? NET[c.terminal] : null;
  };
  const fase = net('fase');
  const neutro = net('neutro');
  const terra = net('terraRede');
  const terraMotor = net('terraMotor');
  const energized = OUTPUT(inv);
  const checks = buildChecks(wiring);
  const motorF = wiring.Fm?.terminal === 'F';
  const hintF = motorF
    ? ' Atenção: o fio com a etiqueta F é do motor (era o FECHA da central antiga), não a fase da rede.'
    : '';

  const result = (
    outcome: Outcome,
    title: string,
    text: string,
    motion: Result['motion'] = 'parado',
    powered = false,
  ): Result => ({
    outcome,
    motion,
    powered,
    title,
    text,
    checks,
    done: outcome === 'abre' && checks.every((c) => c.ok),
  });

  if (
    fase === 'terra' ||
    (fase !== null && terra === fase) ||
    (fase !== null && terraMotor === fase)
  )
    return result(
      'curto-terra',
      'O disjuntor desarmou na hora',
      'A fase foi direto ao terra. É um curto: o disjuntor (ou o DR) desliga na mesma hora. Confira onde está cada fio verde e amarelo e o fio da fase.' +
        hintF,
    );
  if (fase !== null && fase === neutro)
    return result(
      'curto',
      'O disjuntor desarmou na hora',
      'A fase e o neutro foram parar no mesmo ponto. Lembre que, por dentro da placa, o N e o COM são o mesmo condutor.' +
        hintF,
    );
  if (fase === null || neutro === null || neutro === 'terra')
    return result(
      'sem-energia',
      'Nada acontece: o LED REDE fica apagado',
      (fase === null
        ? 'A fase da rede não chegou à placa.'
        : 'O neutro da rede não chegou ao borne N, então a corrente não tem por onde voltar.') +
        hintF,
    );
  if (fase === 'saidaAbre' || fase === 'saidaFecha')
    return result(
      'fase-direta',
      'Perigo: o motor parte sem comando',
      'A fase foi direto a um borne do motor, sem passar pelo TRIAC e pelos relés. O motor gira assim que o disjuntor liga, sem comando, e não para no fim de curso.',
      wiring.C && wiring.A && wiring.Fm
        ? fase === 'saidaAbre'
          ? 'abrindo'
          : 'fechando'
        : 'parado',
      false,
    );
  if (neutro === 'saidaAbre' || neutro === 'saidaFecha')
    return result(
      'fusivel',
      'O fusível da central queimou',
      'O neutro foi para um borne do motor. No comando, o relé levou a fase a esse borne e fechou um curto pela placa: o fusível de 10 A queimou.',
      'parado',
      true,
    );
  if (
    (terra && terra !== 'terra' && terra !== 'comum') ||
    (terraMotor && terraMotor !== 'terra' && terraMotor !== 'comum')
  ) {
    // An earth wire on an output: the command puts the phase on the earth.
    const onEnergized = terra === energized || terraMotor === energized;
    if (onEnergized)
      return result(
        'curto-terra',
        'No comando, o disjuntor desarmou',
        'Um fio de terra estava num borne do motor. Quando o relé levou a fase a esse borne, ela foi direto ao terra.',
        'parado',
        true,
      );
  }

  // The board is powered (F and N may be swapped). Now the motor.
  const swapped = fase === 'comum';
  const c = net('C');
  const ends = [net('A'), net('Fm')];
  const caps = [net('cap1'), net('cap2')];
  const capOk = caps.includes('saidaAbre') && caps.includes('saidaFecha');

  if (c === null)
    return result(
      'parado',
      'O motor não faz nada',
      'O fio comum do motor está solto: a corrente chega ao enrolamento mas não tem por onde voltar. O LED REDE acende e o relé estala, mas o portão não se mexe.',
      'parado',
      true,
    );
  if (c !== 'comum')
    return result(
      'zumbe',
      'O motor zumbe e não parte direito',
      'O fio C (o comum) não está no borne COM. Com o comum trocado com uma das pontas, os enrolamentos ficam ligados de outro jeito, o motor perde o campo girante e não parte direito. Ache o comum medindo, como na aula 16.2.',
      'parado',
      true,
    );
  if (ends.some((e) => e !== 'saidaAbre' && e !== 'saidaFecha') || ends[0] === ends[1])
    return result(
      'zumbe',
      'O motor zumbe e não parte',
      'Uma ponta dos enrolamentos não está nos bornes ABRE e FECHA. Com um enrolamento só, o motor não tem campo girante: zumbe parado e esquenta.' +
        hintF,
      'parado',
      true,
    );
  if (!capOk)
    return result(
      'zumbe',
      'O motor zumbe e não parte',
      'O capacitor não está entre os dois bornes CAP. Sem ele, a corrente do segundo enrolamento não fica defasada, não há campo girante, e o motor zumbe parado e esquenta.',
      'parado',
      true,
    );

  const opens = (wiring.A && NET[wiring.A.terminal] === energized) === true;
  const swapNote = swapped
    ? ' Mas a fase entrou pelo N: o COM e o motor ficam com tensão o tempo todo, mesmo com o portão parado, e o fusível fica no neutro. Troque os fios de F e N.'
    : '';
  if (opens)
    return result(
      'abre',
      checks.every((ch) => ch.ok) ? 'O portão abriu' : 'O portão abriu, mas falta corrigir',
      'O primeiro comando abriu o portão: ABRE e FECHA estão certos.' + swapNote,
      'abrindo',
      true,
    );
  return result(
    'fecha',
    'O portão saiu fechando',
    'Os enrolamentos estão trocados para esta central. Pare o portão, desligue o disjuntor e troque de lugar os fios de ABRE e FECHA, ou ligue a chave DIP INV (também com o disjuntor desligado).' +
      swapNote,
    'fechando',
    true,
  );
}

function buildChecks(wiring: Wiring): Check[] {
  const on = (w: WireId, ...ts: TerminalId[]) => {
    const c = wiring[w];
    return c !== undefined && ts.includes(c.terminal);
  };
  const made = (Object.keys(wiring) as WireId[]).filter((w) => wiring[w]);
  const seq = (w: WireId) => wiring[w]?.seq ?? Infinity;
  const first = made.reduce<WireId | null>((a, w) => (a === null || seq(w) < seq(a) ? w : a), null);
  const network = ['fase', 'neutro'] as WireId[];
  const others = made.filter((w) => !network.includes(w));
  const lastOk =
    network.every((w) => wiring[w]) && others.every((o) => network.every((n) => seq(n) > seq(o)));
  return [
    {
      ok: on('terraRede', 'T') && on('terraMotor', 'T'),
      text: 'Os dois terras (da rede e da carcaça do motor) no borne ⏚',
    },
    { ok: on('fase', 'F') && on('neutro', 'N'), text: 'Fase no F e neutro no N' },
    {
      ok: on('C', 'COM') && on('A', 'ABRE', 'FECHA') && on('Fm', 'ABRE', 'FECHA'),
      text: 'Comum do motor no COM e as pontas em ABRE e FECHA',
    },
    {
      ok: on('cap1', 'CAP1', 'CAP2') && on('cap2', 'CAP1', 'CAP2'),
      text: 'Capacitor nos dois CAP',
    },
    {
      ok: first === 'terraRede' || first === 'terraMotor',
      text: 'O primeiro fio ligado foi um terra',
    },
    { ok: lastOk, text: 'A fase e o neutro foram os últimos a ser ligados' },
  ];
}
