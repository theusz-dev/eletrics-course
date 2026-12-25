/*
 * Guided challenges of lesson 19.9, checked by running the student's program
 * against a script of inputs and expected outputs. Pure.
 */
import {
  build,
  coil,
  ctu,
  initialState,
  nc,
  no,
  par,
  reset,
  rung,
  scan,
  ser,
  set,
  ton,
  type Bits,
  type Program,
} from './program';

export const SCAN_MS = 50;

export interface CheckStep {
  /** Inputs changed at the start of the step (the others stay). */
  set?: Bits;
  /** How long the step lasts. */
  waitMs?: number;
  /** Outputs expected at the end of the step. */
  expect?: Bits;
  /** What the student was supposed to see, when it fails (pt-BR). */
  message?: string;
}

export interface Script {
  /** Input values at power-up (NF devices start at 1). */
  initial: Bits;
  steps: CheckStep[];
}

export interface CheckResult {
  ok: boolean;
  message: string;
}

export function check(program: Program, script: Script, success: string): CheckResult {
  const inputs: Bits = { ...script.initial };
  let state = initialState();
  for (const step of script.steps) {
    Object.assign(inputs, step.set);
    for (let t = 0; t < (step.waitMs ?? 200); t += SCAN_MS)
      state = scan(program, state, inputs, SCAN_MS).state;
    for (const [tag, wanted] of Object.entries(step.expect ?? {})) {
      if (!!state.bits[tag] !== wanted) {
        return {
          ok: false,
          message: `${step.message ?? 'A saída não ficou como esperado.'} (${tag} deveria estar ${wanted ? 'ligada' : 'desligada'}.)`,
        };
      }
    }
  }
  return { ok: true, message: success };
}

export interface Challenge {
  id: string;
  title: string;
  goal: string;
  hint: string;
  /** Machine of machines.ts that the outputs drive. */
  machine: 'bancada' | 'motor' | 'alarme' | 'esteira';
  /** Meaning of each address used by the challenge. */
  symbols: Record<string, string>;
  start: () => Program;
  solution: () => Program;
  script: Script | null;
}

const empty = () => build(rung(null, coil('Q0')));

export const CHALLENGES: Challenge[] = [
  {
    id: 'lampada',
    title: '1. Lâmpada com botão',
    goal: 'A lâmpada (Q0) acende só enquanto o botão S1 (I0) está apertado.',
    hint: 'Um contato NA de I0 antes da bobina Q0. No começo o degrau é um fio direto, por isso a lâmpada já nasce acesa: aperte “Adicionar contato”.',
    machine: 'bancada',
    symbols: { I0: 'S1 botão NA', Q0: 'H1 lâmpada' },
    start: empty,
    solution: () => build(rung(no('I0'), coil('Q0'))),
    script: {
      initial: {},
      steps: [
        { expect: { Q0: false }, message: 'Sem apertar nada, a lâmpada tem de ficar apagada.' },
        {
          set: { I0: true },
          expect: { Q0: true },
          message: 'Com S1 apertado, a lâmpada não acendeu.',
        },
        {
          set: { I0: false },
          expect: { Q0: false },
          message: 'Soltando S1, a lâmpada não apagou.',
        },
      ],
    },
  },
  {
    id: 'selo',
    title: '2. Partida direta com selo',
    goal: 'B1 liga o motor (Q0) e ele continua ligado depois de soltar. B0 ou o térmico desligam. Com o térmico desarmado, acenda o sinaleiro de falha (Q1).',
    hint: 'B0 e FT1 são contatos NF no painel: em repouso a entrada vale 1, por isso no programa você usa contato NA para eles. O selo é um contato de Q0 em paralelo com I0.',
    machine: 'motor',
    symbols: {
      I0: 'B1 liga (NA)',
      I1: 'B0 desliga (NF)',
      I2: 'FT1 térmico (NF)',
      Q0: 'K1 motor',
      Q1: 'H2 falha',
    },
    start: empty,
    solution: () =>
      build(
        rung(ser(par(no('I0'), no('Q0')), no('I1'), no('I2')), coil('Q0')),
        rung(nc('I2'), coil('Q1')),
      ),
    script: {
      initial: { I1: true, I2: true },
      steps: [
        { expect: { Q0: false, Q1: false }, message: 'Ao ligar o CLP, nada pode partir sozinho.' },
        { set: { I0: true }, expect: { Q0: true }, message: 'Apertando B1, o motor não ligou.' },
        {
          set: { I0: false },
          waitMs: 500,
          expect: { Q0: true },
          message: 'Soltando B1, o motor parou: falta o selo.',
        },
        {
          set: { I1: false },
          expect: { Q0: false },
          message: 'Apertando B0, o motor não desligou.',
        },
        {
          set: { I1: true },
          expect: { Q0: false },
          message: 'Soltando B0, o motor não pode religar sozinho.',
        },
        { set: { I0: true }, expect: { Q0: true } },
        { set: { I0: false }, expect: { Q0: true } },
        {
          set: { I2: false },
          expect: { Q0: false, Q1: true },
          message: 'Com o térmico desarmado, o motor desliga e o sinaleiro de falha acende.',
        },
        {
          set: { I2: true },
          expect: { Q0: false, Q1: false },
          message: 'Depois do rearme, o motor continua parado e o sinaleiro apaga.',
        },
        {
          set: { I0: true, I1: false },
          expect: { Q0: false },
          message: 'Com B0 apertado, o desliga tem de ganhar do liga.',
        },
      ],
    },
  },
  {
    id: 'alarme',
    title: '3. Alarme com Set e Reset',
    goal: 'Se a porta abrir (I0), a sirene (Q0) toca e continua tocando mesmo que a porta feche. O botão de rearme (I1) cala, mas só se a porta estiver fechada.',
    hint: 'Uma bobina Set (S) e uma Reset (R) para Q0. Os degraus rodam de cima para baixo: o que vem por último ganha. Coloque o Set depois do Reset.',
    machine: 'alarme',
    symbols: { I0: 'Porta aberta', I1: 'S2 rearme (NA)', Q0: 'Sirene' },
    start: empty,
    solution: () => build(rung(no('I1'), reset('Q0')), rung(no('I0'), set('Q0'))),
    script: {
      initial: {},
      steps: [
        { expect: { Q0: false }, message: 'Com a porta fechada, a sirene fica quieta.' },
        { set: { I0: true }, expect: { Q0: true }, message: 'A porta abriu e a sirene não tocou.' },
        {
          set: { I0: false },
          waitMs: 1000,
          expect: { Q0: true },
          message: 'A porta fechou e a sirene calou: o alarme precisa memorizar.',
        },
        { set: { I1: true }, expect: { Q0: false }, message: 'O rearme não calou a sirene.' },
        { set: { I1: false }, expect: { Q0: false } },
        { set: { I0: true }, expect: { Q0: true } },
        {
          set: { I1: true },
          expect: { Q0: true },
          message: 'Com a porta aberta, o rearme não pode calar a sirene.',
        },
      ],
    },
  },
  {
    id: 'aviso',
    title: '4. Aviso antes da partida (TON)',
    goal: 'Ao apertar B1, a buzina (Q1) toca por 3 s e só depois o motor (Q0) parte. A buzina cala quando o motor parte. B0 desliga tudo.',
    hint: 'Guarde o pedido de partida numa memória M0 com selo. M0 alimenta um TON T0 de 3 s. Contato T0 liga Q0; M0 em série com T0 NF liga a buzina.',
    machine: 'motor',
    symbols: {
      I0: 'B1 liga (NA)',
      I1: 'B0 desliga (NF)',
      I2: 'FT1 térmico (NF)',
      Q0: 'K1 motor',
      Q1: 'Buzina',
      M0: 'Pedido de partida',
      T0: 'Tempo de aviso',
    },
    start: empty,
    solution: () =>
      build(
        rung(ser(par(no('I0'), no('M0')), no('I1'), no('I2')), coil('M0')),
        rung(no('M0'), ton('T0', 3)),
        rung(no('T0'), coil('Q0')),
        rung(ser(no('M0'), nc('T0')), coil('Q1')),
      ),
    script: {
      initial: { I1: true, I2: true },
      steps: [
        { expect: { Q0: false, Q1: false }, message: 'Nada liga sozinho.' },
        {
          set: { I0: true },
          expect: { Q1: true, Q0: false },
          message: 'Ao apertar B1, primeiro só a buzina toca.',
        },
        {
          set: { I0: false },
          waitMs: 2000,
          expect: { Q1: true, Q0: false },
          message: 'Com 2,2 s a buzina ainda toca e o motor ainda espera.',
        },
        {
          waitMs: 1200,
          expect: { Q0: true, Q1: false },
          message: 'Depois de 3 s o motor parte e a buzina cala.',
        },
        {
          set: { I1: false },
          expect: { Q0: false, Q1: false },
          message: 'B0 tem de desligar tudo.',
        },
        {
          set: { I1: true },
          waitMs: 3500,
          expect: { Q0: false },
          message: 'Depois de B0, o motor não volta sozinho.',
        },
      ],
    },
  },
  {
    id: 'contagem',
    title: '5. Lote de 5 caixas (CTU)',
    goal: 'B1 liga a esteira (Q0). O sensor (I3) conta as caixas. Na quinta, a esteira para e o sinaleiro “lote pronto” (Q1) acende. Apertar B1 de novo zera a contagem e recomeça. B0 desliga.',
    hint: 'Contador C0 com PV 5: o degrau dele é o contato de I3, e o reset é I0. Coloque um contato C0 NF no degrau do selo da esteira.',
    machine: 'esteira',
    symbols: {
      I0: 'B1 liga (NA)',
      I1: 'B0 desliga (NF)',
      I3: 'S3 sensor de caixa',
      Q0: 'Motor da esteira',
      Q1: 'Lote pronto',
      C0: 'Caixas do lote',
    },
    start: empty,
    solution: () =>
      build(
        rung(no('I3'), ctu('C0', 5, 'I0')),
        rung(ser(par(no('I0'), no('Q0')), no('I1'), nc('C0')), coil('Q0')),
        rung(no('C0'), coil('Q1')),
      ),
    script: {
      initial: { I1: true },
      steps: [
        { expect: { Q0: false, Q1: false }, message: 'Nada liga sozinho.' },
        { set: { I0: true }, expect: { Q0: true }, message: 'B1 não ligou a esteira.' },
        {
          set: { I0: false },
          expect: { Q0: true },
          message: 'A esteira precisa continuar depois de soltar B1.',
        },
        ...boxes(4),
        { expect: { Q0: true, Q1: false }, message: 'Com 4 caixas a esteira ainda anda.' },
        ...boxes(1),
        {
          expect: { Q0: false, Q1: true },
          message: 'Na 5ª caixa a esteira para e o sinaleiro acende.',
        },
        {
          set: { I0: true },
          waitMs: 300,
          expect: { Q0: true, Q1: false },
          message: 'B1 deve zerar o contador e recomeçar.',
        },
        { set: { I0: false }, expect: { Q0: true } },
        ...boxes(1),
        {
          expect: { Q0: true, Q1: false },
          message: 'Depois de zerar, a contagem recomeça do zero.',
        },
        { set: { I1: false }, expect: { Q0: false }, message: 'B0 não desligou a esteira.' },
      ],
    },
  },
  {
    id: 'livre',
    title: 'Modo livre',
    goal: 'Monte o que quiser. Quatro entradas viram chaves e as saídas viram lâmpadas.',
    hint: 'Experimente um pisca-pisca com dois temporizadores, ou uma porta lógica E e OU da aula de eletrônica digital.',
    machine: 'bancada',
    symbols: { I0: 'S1', I1: 'S2', I2: 'S3', I3: 'S4' },
    start: () =>
      build(rung(ser(no('I0'), no('I1')), coil('Q0')), rung(par(no('I2'), no('I3')), coil('Q1'))),
    solution: () => build(rung(ser(no('I0'), no('I1')), coil('Q0'))),
    script: null,
  },
];

/** `n` boxes passing the sensor. */
export function boxes(n: number): CheckStep[] {
  return Array.from({ length: n }, () => [{ set: { I3: true } }, { set: { I3: false } }]).flat();
}

export const challenge = (id: string) => CHALLENGES.find((c) => c.id === id)!;
