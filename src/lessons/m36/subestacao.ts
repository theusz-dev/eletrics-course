/**
 * Lesson 36.7: one line bay of a 138 kV substation. From the bus to the line:
 * bus disconnector (S1), circuit breaker (DJ), line disconnector (S2) and the
 * line earthing switch (ST). Disconnectors only open or close without current:
 * they have no arc chamber. The breaker interrupts load and short circuits.
 * The interlocks (intertravamentos) refuse an unsafe operation; with them off,
 * the student sees what the unsafe operation does.
 *
 * Also the protection of a feeder against a fault: the relay sees the fault
 * current, the breaker opens, waits and recloses. A transient fault (a branch
 * touching, lightning) is gone at the reclose; a permanent one (a fallen tree)
 * trips again and the breaker locks out. Times are typical.
 */

export type SwitchId = 'S1' | 'DJ' | 'S2' | 'ST';

export interface Bay {
  S1: boolean;
  DJ: boolean;
  S2: boolean;
  ST: boolean;
  /** The other end of the line has already been opened by the other substation. */
  remoteOpen: boolean;
  /** Something irreversible happened. */
  accident: string | null;
}

/** Closed = true. In service: everything closed except the earthing switch. */
export const IN_SERVICE: Bay = {
  S1: true,
  DJ: true,
  S2: true,
  ST: false,
  remoteOpen: false,
  accident: null,
};

export const SWITCH_LABELS: Record<SwitchId, string> = {
  S1: 'Seccionadora de barra (S1)',
  DJ: 'Disjuntor (DJ)',
  S2: 'Seccionadora de linha (S2)',
  ST: 'Chave de aterramento da linha (ST)',
};

/** The line is energised from this end or from the other one. */
export const lineLive = (b: Bay) => (b.S1 && b.DJ && b.S2) || !b.remoteOpen;
/** Load current flows through the bay. */
export const carriesLoad = (b: Bay) => b.S1 && b.DJ && b.S2 && !b.ST;

export interface OperationResult {
  bay: Bay;
  /** Refused by an interlock, with the reason. */
  refused?: string;
  message: string;
}

export function operate(b: Bay, id: SwitchId, interlocks: boolean): OperationResult {
  if (b.accident) return { bay: b, message: 'Depois de um acidente, nada mais se opera aqui.' };
  const next = { ...b, [id]: !b[id] };
  const verb = next[id] ? 'fechada' : 'aberta';

  if (id === 'S1' || id === 'S2') {
    if (b.DJ) {
      if (interlocks)
        return {
          bay: b,
          refused: 'disjuntor-fechado',
          message:
            'Recusado pelo intertravamento: seccionadora só abre ou fecha com o disjuntor aberto.',
        };
      if (carriesLoad(b) || carriesLoad(next))
        return {
          bay: { ...next, accident: 'arco' },
          message:
            'Arco elétrico! A seccionadora não tem câmara de extinção: abrir ou fechar com corrente puxa um arco de metros entre os contatos, que pode virar um curto entre fases e atingir quem está perto.',
        };
    }
    if (id === 'S2' && next.S2 && b.ST)
      return interlocks
        ? {
            bay: b,
            refused: 'terra-fechado',
            message: 'Recusado: não se fecha a seccionadora com a linha aterrada.',
          }
        : {
            bay: next,
            message: 'Seccionadora fechada sobre a linha aterrada. Se o disjuntor fechar, é curto.',
          };
    return { bay: next, message: `${SWITCH_LABELS[id]} ${verb}.` };
  }

  if (id === 'DJ') {
    if (next.DJ && b.ST && b.S1 && b.S2)
      return {
        bay: { ...next, DJ: false },
        message:
          'O disjuntor fechou sobre a linha aterrada: curto-circuito franco. A proteção abriu o disjuntor em menos de 0,1 s, mas a chave de terra e o disjuntor sofreram o esforço de um curto.',
      };
    return {
      bay: next,
      message: next.DJ
        ? 'Disjuntor fechado.'
        : 'Disjuntor aberto: ele interrompeu a corrente de carga na câmara dele.',
    };
  }

  // Earthing switch.
  if (next.ST) {
    const liveHere = b.S1 && b.DJ && b.S2;
    if (b.S2 || !b.remoteOpen || liveHere) {
      if (interlocks)
        return {
          bay: b,
          refused: 'linha-energizada',
          message: b.S2
            ? 'Recusado: abra a seccionadora de linha antes de aterrar.'
            : 'Recusado: a linha ainda está energizada pela outra ponta. Peça a abertura do outro lado e confirme a ausência de tensão.',
        };
      return {
        bay: { ...next, accident: 'aterramento' },
        message:
          'Curto-circuito pela chave de terra! Aterrar uma linha energizada provoca um curto franco: a chave é destruída e a proteção desliga a linha às pressas.',
      };
    }
  }
  return { bay: next, message: `${SWITCH_LABELS[id]} ${verb}.` };
}

/** The line is released for maintenance: open on both ends and earthed. */
export const releasedForWork = (b: Bay) =>
  !b.accident && !b.DJ && !b.S1 && !b.S2 && b.ST && b.remoteOpen;

/** Safe order to release the line, in the order the lesson teaches. */
export const RELEASE_ORDER: (SwitchId | 'remote')[] = ['DJ', 'S2', 'S1', 'remote', 'ST'];

// ---------------------------------------------------------------- protection

export type FaultKind = 'transitoria' | 'permanente';

export interface ProtectionEvent {
  /** Time after the fault (s). */
  t: number;
  text: string;
}

/** Typical times of a feeder breaker with one automatic reclose. */
export const RELAY_TIME = 0.05;
export const BREAKER_TIME = 0.05;
export const RECLOSE_DEAD_TIME = 1;
/** Fault current against the normal load current of the feeder (typical). */
export const FAULT_MULTIPLE = 12;

export function protection(kind: FaultKind, reclose: boolean): ProtectionEvent[] {
  const trip = RELAY_TIME + BREAKER_TIME;
  const ev: ProtectionEvent[] = [
    { t: 0, text: `Curto na rede: a corrente sobe para uns ${FAULT_MULTIPLE} vezes a normal.` },
    { t: RELAY_TIME, text: 'O relé compara a corrente com o ajuste e manda abrir.' },
    { t: trip, text: 'O disjuntor abre e apaga o arco: o bairro inteiro pisca e apaga.' },
  ];
  if (!reclose) {
    ev.push({
      t: trip,
      text: 'Sem religamento: o bairro fica sem energia até a equipe percorrer a rede.',
    });
    return ev;
  }
  const back = trip + RECLOSE_DEAD_TIME;
  if (kind === 'transitoria') {
    ev.push({
      t: back,
      text: 'Religamento automático: o galho já caiu, o arco se apagou. A energia volta e fica.',
    });
  } else {
    ev.push({ t: back, text: 'Religamento automático: a árvore continua sobre os fios.' });
    ev.push({
      t: back + trip,
      text: 'O curto volta, o relé manda abrir de novo e o disjuntor bloqueia: só religa depois que a equipe remover a árvore.',
    });
  }
  return ev;
}

/** The feeder ends with energy? */
export const restored = (kind: FaultKind, reclose: boolean) => reclose && kind === 'transitoria';
