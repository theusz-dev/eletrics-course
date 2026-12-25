/**
 * Power-up of the study board (lessons 27.2 and 27.4): what the bench
 * supply's ammeter shows, and what each line measures, for a good board and
 * for each fault. Numbers are typical of current phones on a bench supply
 * at the battery connector; the lessons say so.
 */
import type { NetId } from './placa';

export type BootFault =
  'nenhum' | 'curto' | 'botao' | 'fl1' | 'bobina-l2' | 'memoria' | 'pmic' | 'fuga';

/** Below this, the PMIC does not start (undervoltage lockout). */
export const UVLO = 3.4;
/** Above this, the supply is past what a phone battery ever gives. */
export const VMAX = 4.4;
/** Resistance the supply sees with VDD_MAIN shorted (Ω): cable, copper and the short. */
export const SHORT_OHMS = 0.25;

/** Deterministic noise in [−1, 1], changing every 80 ms. */
function noise(t: number, seed: number): number {
  const k = Math.floor(t / 0.08) * 7919 + seed * 104729;
  const x = Math.sin(k * 12.9898) * 43758.5453;
  return 2 * (x - Math.floor(x)) - 1;
}

/**
 * Current the board asks for (A), `t` seconds after the supply was
 * connected, with the power button pressed at `press` (s, or undefined).
 */
export function demand(
  fault: BootFault,
  t: number,
  press: number | undefined,
  volts: number,
): number {
  const standby = fault === 'fuga' ? 0.025 + 0.0005 * noise(t, 5) : 0;
  if (volts < UVLO || press === undefined || t < press) return standby;
  const tau = t - press;
  switch (fault) {
    case 'botao':
    case 'fl1':
    case 'pmic':
      return 0;
    case 'bobina-l2':
      return tau < 1.6 ? 0.04 + 0.006 * noise(t, 2) : 0;
    case 'memoria':
      return tau < 0.4 ? 0.03 : 0.09 + 0.0008 * noise(t, 3);
    default: {
      let i: number;
      if (tau < 0.4) i = 0.03;
      else if (tau < 1.2) i = 0.07 + 0.01 * noise(t, 1);
      else if (tau < 7) i = 0.22 + 0.11 * noise(t, 1);
      else i = 0.12 + 0.06 * Math.exp(-(tau - 7) / 4) + 0.02 * noise(t, 4);
      return i + standby;
    }
  }
}

export interface SupplyReading {
  volts: number;
  amps: number;
  /** In current limit (the CC lamp of the supply). */
  limiting: boolean;
}

/** What the bench supply shows, with its voltage and current limit set. */
export function supply(
  fault: BootFault,
  t: number,
  press: number | undefined,
  set: { volts: number; limit: number },
): SupplyReading {
  if (fault === 'curto') {
    const i = set.volts / SHORT_OHMS;
    if (i <= set.limit) return { volts: set.volts, amps: i, limiting: false };
    return { volts: set.limit * SHORT_OHMS, amps: set.limit, limiting: true };
  }
  const i = demand(fault, t, press, set.volts);
  if (i <= set.limit) return { volts: set.volts, amps: i, limiting: false };
  return { volts: set.volts * 0.6, amps: set.limit, limiting: true };
}

// ---------------------------------------------------------------------------
// Lines (lesson 27.4).

export type Moment = 'antes' | 'apertando' | 'depois1' | 'depois10';

export const MOMENTS: { id: Moment; label: string }[] = [
  { id: 'antes', label: 'Fonte ligada, antes de apertar o botão' },
  { id: 'apertando', label: 'Com o botão liga apertado' },
  { id: 'depois1', label: '1 segundo depois de soltar' },
  { id: 'depois10', label: '10 segundos depois de soltar' },
];

/** The lines the student can measure, in the order the board brings them up. */
export const MEASURED: NetId[] = [
  'VBAT_CON',
  'VBAT',
  'VDD_MAIN',
  'PP1V8_AON',
  'PWR_KEY',
  'VDD_CPU',
  'PP1V1',
  'PP1V8',
  'PP3V0',
  'VCC_UFS',
  'RESET_N',
  'PS_HOLD',
  'BL_OUT',
];

const ON: Partial<Record<NetId, number>> = {
  VBAT_CON: 3.85,
  VBAT: 3.85,
  VDD_MAIN: 3.85,
  PP1V8_AON: 1.8,
  PWR_KEY: 1.8,
  VDD_CPU: 0.8,
  PP1V1: 1.1,
  PP1V8: 1.8,
  PP3V0: 3,
  VCC_UFS: 2.5,
  RESET_N: 1.8,
  PS_HOLD: 1.8,
  BL_OUT: 20,
};

/** Only the battery side: what a board shows before the button. */
const STANDBY: NetId[] = ['VBAT_CON', 'VBAT', 'VDD_MAIN', 'PP1V8_AON', 'PWR_KEY'];
/** The boost passes its input through its diode while off. */
const BL_IDLE = 3.5;

/** Voltage of a line (V) at a moment, with the board's fault. */
export function lineVolts(fault: BootFault, moment: Moment, net: NetId): number {
  if (fault === 'fl1') return net === 'VBAT_CON' ? 3.85 : 0;
  if (fault === 'pmic') {
    return ['VBAT_CON', 'VBAT', 'VDD_MAIN'].includes(net) ? 3.85 : net === 'BL_OUT' ? BL_IDLE : 0;
  }
  const idle = (n: NetId) => (n === 'BL_OUT' ? BL_IDLE : STANDBY.includes(n) ? (ON[n] ?? 0) : 0);
  if (moment === 'antes') return idle(net);
  if (moment === 'apertando') {
    if (net === 'PWR_KEY') return fault === 'botao' ? 1.8 : 0;
    return idle(net);
  }
  if (fault === 'botao') return idle(net);
  if (fault === 'bobina-l2') {
    if (moment === 'depois10') return idle(net);
    if (net === 'VDD_CPU') return ON.VDD_CPU!;
    return STANDBY.includes(net) || net === 'BL_OUT' ? idle(net) : 0;
  }
  if (fault === 'memoria' && net === 'BL_OUT') return BL_IDLE;
  return ON[net] ?? 0;
}

export interface SequenceFault {
  id: BootFault;
  /** The part to point at. */
  answer: string;
  label: string;
  explanation: string;
}

export const SEQUENCE_FAULTS: SequenceFault[] = [
  {
    id: 'botao',
    answer: 'J4',
    label: 'Flex do botão liga (conector J4)',
    explanation:
      'O PWR_KEY continua em 1,8 V com o botão apertado: o aperto não chega à placa. Confira o conector J4 e o flex dos botões.',
  },
  {
    id: 'fl1',
    answer: 'FL1',
    label: 'Filtro FL1, na linha da bateria',
    explanation:
      'Há 3,85 V no conector da bateria e 0 V logo depois do FL1. A peça em série abriu. Meça a continuidade dela com a placa desligada.',
  },
  {
    id: 'bobina-l2',
    answer: 'L2',
    label: 'Bobina L2, da linha PP1V1',
    explanation:
      'O PMIC liga a VDD_CPU e para na PP1V1, que fica em 0 V. Sem todas as linhas certas, ele desliga tudo depois de um instante. A bobina L2 está aberta.',
  },
  {
    id: 'memoria',
    answer: 'U5',
    label: 'Memória de armazenamento (U5)',
    explanation:
      'Todas as linhas estão certas, o processador saiu do reset e a corrente para em 90 mA, sem oscilar. Ele não consegue ler o sistema na memória.',
  },
  {
    id: 'pmic',
    answer: 'U4',
    label: 'PMIC (U4)',
    explanation:
      'A VDD_MAIN chega ao PMIC, mas a PP1V8_AON, que ele mesmo gera, está em 0 V, e o PWR_KEY também, porque o pull-up vem dela. O PMIC não acorda.',
  },
];

// ---------------------------------------------------------------------------
// The six phones on the supply (lesson 27.2).

export type Pattern = 'normal' | 'curto' | 'sem-consumo' | 'fuga' | 'parado' | 'desliga';

export const PATTERNS: { id: Pattern; label: string }[] = [
  { id: 'normal', label: 'Liga normalmente' },
  { id: 'curto', label: 'Curto: vai ao limite assim que conecta' },
  { id: 'sem-consumo', label: 'Não consome nada, nem com o botão' },
  { id: 'fuga', label: 'Consome sem ninguém apertar o botão' },
  { id: 'parado', label: 'Para num valor fixo e não sai dele' },
  { id: 'desliga', label: 'Começa a ligar e desliga sozinho' },
];

export const PHONES: { id: string; fault: BootFault; pattern: Pattern; explanation: string }[] = [
  {
    id: 'A',
    fault: 'nenhum',
    pattern: 'normal',
    explanation:
      'Zero antes do botão, um degrau pequeno quando o PMIC liga as linhas e uma corrente que oscila enquanto o sistema carrega. É o desenho de uma placa boa.',
  },
  {
    id: 'B',
    fault: 'curto',
    pattern: 'curto',
    explanation:
      'A corrente bate no limite e a tensão despenca no instante em que a fonte é ligada, sem botão nenhum. A linha principal está em curto: é o assunto da aula de curto.',
  },
  {
    id: 'C',
    fault: 'botao',
    pattern: 'sem-consumo',
    explanation:
      'Nada se mexe, nem com o botão. Pode faltar a linha principal, o sinal do botão ou o próprio PMIC: a aula de linhas de alimentação mostra como separar os três.',
  },
  {
    id: 'D',
    fault: 'memoria',
    pattern: 'parado',
    explanation:
      'As linhas ligam, mas a corrente fica parada em 90 mA, como um relógio quebrado. O processador não passa da primeira etapa. Suspeite da memória ou do processador.',
  },
  {
    id: 'E',
    fault: 'bobina-l2',
    pattern: 'desliga',
    explanation:
      'Um degrau de 40 mA por um segundo e meio, e zero de novo. O PMIC começou a sequência, achou uma linha que não subiu e desligou tudo para se proteger.',
  },
  {
    id: 'F',
    fault: 'fuga',
    pattern: 'fuga',
    explanation:
      'Ele liga, mas antes do botão já puxava 25 mA. Um celular desligado deveria puxar quase nada. Há uma fuga: um curto parcial que descarrega a bateria de um dia para o outro.',
  },
];
