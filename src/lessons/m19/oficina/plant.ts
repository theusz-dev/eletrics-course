/*
 * The two plants of the workshop of lesson 19.10, a water tank pump and a
 * conveyor, with selectable faults. Pure. In both, the thermal relay contact
 * (95-96) is also wired in series with the contactor coil.
 */
import { boxes, type Script } from '../ladder/challenges';
import { BOX_PITCH_MM, boxAtSensor, type InputDef } from '../ladder/machines';
import {
  build,
  coil,
  ctu,
  nc,
  no,
  par,
  rung,
  ser,
  type Bits,
  type Program,
} from '../ladder/program';

export type ProjectId = 'caixa' | 'esteira';

export type FaultId =
  | 'nenhum'
  | 'boia-alta'
  | 'fio-boia-baixa'
  | 'bomba'
  | 'sensor-sujo'
  | 'sensor-desalinhado'
  | 'fio-desliga'
  | 'saida-queimada'
  | 'bobina'
  | 'motor-travado';

export interface Fault {
  id: FaultId;
  label: string;
  /** How a technician tells it apart (pt-BR). */
  explanation: string;
}

export const FAULTS: Record<FaultId, Fault> = {
  nenhum: {
    id: 'nenhum',
    label: 'Sem defeito',
    explanation: 'Tudo funciona como o programa manda.',
  },
  'boia-alta': {
    id: 'boia-alta',
    label: 'Boia de nível alto presa',
    explanation:
      'A água passa do ponto de cima e o LED de I1 nunca acende. O CLP não tem como saber que encheu.',
  },
  'fio-boia-baixa': {
    id: 'fio-boia-baixa',
    label: 'Fio da boia de nível baixo rompido',
    explanation:
      'O LED de I0 fica apagado mesmo com água acima da boia. Para o programa a caixa está sempre baixa, e a bomba liga e desliga o tempo todo perto do nível alto.',
  },
  bomba: {
    id: 'bomba',
    label: 'Bomba sem escorva (girando em falso)',
    explanation:
      'Saída, contator e motor funcionam, mas o nível não sobe e a corrente fica abaixo do normal: a bomba não está puxando água.',
  },
  'sensor-sujo': {
    id: 'sensor-sujo',
    label: 'Sensor de caixa sujo (não detecta)',
    explanation: 'A caixa passa na frente e o LED de I3 não acende, então o contador não anda.',
  },
  'sensor-desalinhado': {
    id: 'sensor-desalinhado',
    label: 'Sensor de caixa desalinhado (sempre detectando)',
    explanation:
      'O LED de I3 fica aceso sem caixa. O contador só conta quando o bit passa de 0 para 1, então conta uma vez e para.',
  },
  'fio-desliga': {
    id: 'fio-desliga',
    label: 'Fio do botão desliga rompido',
    explanation:
      'O LED de I1, que deveria estar aceso em repouso, está apagado. É o mesmo que um B0 apertado para sempre: por isso o desliga é NF.',
  },
  'saida-queimada': {
    id: 'saida-queimada',
    label: 'Contato da saída Q0 do CLP queimado',
    explanation:
      'O LED de Q0 acende, mas não há tensão em A1-A2 do contator: o problema está entre o CLP e a bobina, com o programa certo.',
  },
  bobina: {
    id: 'bobina',
    label: 'Bobina do contator aberta',
    explanation: 'Há tensão em A1-A2 e o contator não atraca: a bobina está interrompida.',
  },
  'motor-travado': {
    id: 'motor-travado',
    label: 'Motor travado',
    explanation:
      'O contator atraca, a corrente sobe muito, o eixo não gira e em poucos segundos o térmico desarma.',
  },
};

export interface Project {
  id: ProjectId;
  title: string;
  goal: string;
  symbols: Record<string, string>;
  inputs: InputDef[];
  outputs: { tag: string; label: string }[];
  faults: FaultId[];
  solution: () => Program;
  script: Script;
  /** Current of the healthy motor (A). */
  current: number;
}

export const PROJECTS: Record<ProjectId, Project> = {
  caixa: {
    id: 'caixa',
    title: 'Caixa d’água',
    goal: 'A bomba liga quando o nível cai abaixo da boia baixa e só desliga quando chega à boia alta. Não roda com a cisterna vazia nem com o térmico desarmado, e nesses dois casos o sinaleiro de falha acende.',
    symbols: {
      I0: 'Boia baixa (1 = molhada)',
      I1: 'Boia alta (1 = molhada)',
      I2: 'Cisterna com água',
      I3: 'Térmico (NF)',
      Q0: 'K1 bomba',
      Q1: 'H1 falha',
    },
    inputs: [
      { tag: 'I0', label: 'Boia baixa', kind: 'sensor' },
      { tag: 'I1', label: 'Boia alta', kind: 'sensor' },
      { tag: 'I2', label: 'Boia da cisterna', kind: 'sensor' },
      { tag: 'I3', label: 'Térmico', kind: 'sensor' },
    ],
    outputs: [
      { tag: 'Q0', label: 'Contator da bomba' },
      { tag: 'Q1', label: 'Sinaleiro de falha' },
    ],
    faults: [
      'nenhum',
      'boia-alta',
      'fio-boia-baixa',
      'saida-queimada',
      'bobina',
      'bomba',
      'motor-travado',
    ],
    solution: () =>
      build(
        rung(ser(par(nc('I0'), no('Q0')), nc('I1'), no('I2'), no('I3')), coil('Q0')),
        rung(par(nc('I2'), nc('I3')), coil('Q1')),
      ),
    script: {
      initial: { I0: true, I1: false, I2: true, I3: true },
      steps: [
        {
          expect: { Q0: false, Q1: false },
          message: 'Com a caixa pela metade, a bomba fica parada.',
        },
        {
          set: { I0: false },
          expect: { Q0: true },
          message: 'O nível caiu abaixo da boia baixa e a bomba não ligou.',
        },
        {
          set: { I0: true },
          waitMs: 500,
          expect: { Q0: true },
          message: 'A bomba parou assim que passou da boia baixa: falta o selo.',
        },
        {
          set: { I1: true },
          expect: { Q0: false },
          message: 'A caixa encheu e a bomba não desligou.',
        },
        {
          set: { I1: false },
          expect: { Q0: false },
          message: 'A bomba religou antes de o nível cair até a boia baixa.',
        },
        { set: { I0: false }, expect: { Q0: true } },
        {
          set: { I2: false },
          expect: { Q0: false, Q1: true },
          message: 'Com a cisterna vazia, a bomba para e o sinaleiro acende.',
        },
        {
          set: { I2: true },
          expect: { Q0: true, Q1: false },
          message: 'A água voltou à cisterna e a caixa continua baixa: a bomba deve voltar.',
        },
        {
          set: { I3: false },
          expect: { Q0: false, Q1: true },
          message: 'Com o térmico desarmado, a bomba para e o sinaleiro acende.',
        },
      ],
    },
    current: 3,
  },
  esteira: {
    id: 'esteira',
    title: 'Esteira',
    goal: 'B1 liga a esteira, o sensor conta as caixas e na quarta ela para com o sinaleiro “lote pronto” aceso. B1 de novo zera e recomeça. B0 ou o térmico desligam.',
    symbols: {
      I0: 'B1 liga (NA)',
      I1: 'B0 desliga (NF)',
      I2: 'Térmico (NF)',
      I3: 'Sensor de caixa',
      Q0: 'K1 esteira',
      Q1: 'H1 lote pronto',
      C0: 'Caixas do lote',
    },
    inputs: [
      { tag: 'I0', label: 'B1 liga', kind: 'botao-na' },
      { tag: 'I1', label: 'B0 desliga', kind: 'botao-nf' },
      { tag: 'I2', label: 'Térmico', kind: 'sensor' },
      { tag: 'I3', label: 'Sensor de caixa', kind: 'sensor' },
    ],
    outputs: [
      { tag: 'Q0', label: 'Contator da esteira' },
      { tag: 'Q1', label: 'Lote pronto' },
    ],
    faults: [
      'nenhum',
      'sensor-sujo',
      'sensor-desalinhado',
      'fio-desliga',
      'saida-queimada',
      'bobina',
      'motor-travado',
    ],
    solution: () =>
      build(
        rung(no('I3'), ctu('C0', 4, 'I0')),
        rung(ser(par(no('I0'), no('Q0')), no('I1'), no('I2'), nc('C0')), coil('Q0')),
        rung(no('C0'), coil('Q1')),
      ),
    script: {
      initial: { I1: true, I2: true },
      steps: [
        { expect: { Q0: false, Q1: false }, message: 'Nada liga sozinho.' },
        { set: { I0: true }, expect: { Q0: true }, message: 'B1 não ligou a esteira.' },
        {
          set: { I0: false },
          expect: { Q0: true },
          message: 'A esteira precisa continuar depois de soltar B1.',
        },
        ...boxes(3),
        { expect: { Q0: true, Q1: false }, message: 'Com 3 caixas a esteira ainda anda.' },
        ...boxes(1),
        {
          expect: { Q0: false, Q1: true },
          message: 'Na 4ª caixa a esteira para e o sinaleiro acende.',
        },
        {
          set: { I0: true },
          waitMs: 300,
          expect: { Q0: true, Q1: false },
          message: 'B1 deve zerar o contador e recomeçar.',
        },
        { set: { I0: false }, expect: { Q0: true } },
        { set: { I1: false }, expect: { Q0: false }, message: 'B0 não desligou a esteira.' },
        { set: { I1: true }, expect: { Q0: false } },
        { set: { I0: true }, expect: { Q0: true } },
        {
          set: { I0: false, I2: false },
          expect: { Q0: false },
          message: 'Com o térmico desarmado, a esteira para.',
        },
      ],
    },
    current: 2.1,
  },
};

/** The free program the workshop starts with: empty rungs to be filled. */
export const emptyProgram = () => build(rung(null, coil('Q0')), rung(null, coil('Q1')));

export interface PlantState {
  /** Water in the tank, 0 to 100 %. */
  level: number;
  /** Belt travel in millimetres. */
  travel: number;
  angle: number;
  /** Seconds the stalled motor has been heating the thermal relay. */
  heatS: number;
  tripped: boolean;
  /** Times the contactor pulled in. */
  starts: number;
  contactor: boolean;
}

export const LOW_LEVEL = 30;
export const HIGH_LEVEL = 90;
const FILL_PER_S = 9;
const DRAIN_PER_S = 3;
const TRIP_AFTER_S = 4;

export interface Conditions {
  cisternEmpty: boolean;
  /** Someone is using water. */
  consuming: boolean;
}

export const initialPlant = (): PlantState => ({
  level: 55,
  travel: 0,
  angle: 0,
  heatS: 0,
  tripped: false,
  starts: 0,
  contactor: false,
});

export interface Measurements {
  /** Voltage on the contactor coil terminals A1-A2. */
  coil: boolean;
  contactor: boolean;
  turning: boolean;
  current: number;
}

export function measure(
  project: ProjectId,
  state: PlantState,
  fault: FaultId,
  outputs: Bits,
): Measurements {
  const coilOn = !!outputs.Q0 && fault !== 'saida-queimada' && !state.tripped;
  const contactor = coilOn && fault !== 'bobina';
  const stalled = fault === 'motor-travado';
  const nominal = PROJECTS[project].current;
  return {
    coil: coilOn,
    contactor,
    turning: contactor && !stalled,
    current: !contactor ? 0 : stalled ? nominal * 5 : fault === 'bomba' ? nominal * 0.55 : nominal,
  };
}

export function readPlant(
  project: ProjectId,
  state: PlantState,
  fault: FaultId,
  active: ReadonlySet<string>,
  conditions: Conditions,
): Bits {
  if (project === 'caixa') {
    return {
      I0: fault !== 'fio-boia-baixa' && state.level >= LOW_LEVEL,
      I1: fault !== 'boia-alta' && state.level >= HIGH_LEVEL,
      I2: !conditions.cisternEmpty,
      I3: !state.tripped,
    };
  }
  return {
    I0: active.has('I0'),
    I1: fault !== 'fio-desliga' && !active.has('I1'),
    I2: !state.tripped,
    I3: fault === 'sensor-desalinhado' || (fault !== 'sensor-sujo' && boxAtSensor(state.travel)),
  };
}

export function stepPlant(
  project: ProjectId,
  state: PlantState,
  fault: FaultId,
  outputs: Bits,
  conditions: Conditions,
  dtMs: number,
): PlantState {
  const m = measure(project, state, fault, outputs);
  const dt = dtMs / 1000;
  const heatS = m.contactor && fault === 'motor-travado' ? state.heatS + dt : state.heatS;
  let { level, travel } = state;
  if (project === 'caixa') {
    if (m.turning && !conditions.cisternEmpty && fault !== 'bomba') level += FILL_PER_S * dt;
    if (conditions.consuming) level -= DRAIN_PER_S * dt;
    level = Math.min(100, Math.max(0, level));
  } else if (m.turning) travel += 150 * dt;
  return {
    level,
    travel,
    angle: m.turning ? (state.angle + 0.36 * dtMs) % 360 : state.angle,
    heatS,
    tripped: state.tripped || heatS >= TRIP_AFTER_S,
    starts: state.starts + (m.contactor && !state.contactor ? 1 : 0),
    contactor: m.contactor,
  };
}

export const boxesPassed = (travel: number) =>
  Math.floor((travel + BOX_PITCH_MM - 240) / BOX_PITCH_MM);
