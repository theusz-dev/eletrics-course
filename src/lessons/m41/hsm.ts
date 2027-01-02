/**
 * Lesson 41.3: a small hierarchical state machine engine and a coffee
 * machine built on it. Events bubble up from the active leaf to its
 * ancestors; a transition runs exit actions up to the common ancestor and
 * entry actions down to the target, then drills into initial children.
 */

export interface Transition<C> {
  target: string;
  guard?: (ctx: C) => boolean;
  guardLabel?: string;
  action?: string;
}

export interface StateDef<E extends string, C> {
  id: string;
  label: string;
  parent?: string;
  initial?: string;
  entry?: string;
  exit?: string;
  on?: Partial<Record<E, Transition<C>>>;
}

export interface Machine<E extends string, C> {
  states: Record<string, StateDef<E, C>>;
  initial: string;
}

export function path<E extends string, C>(m: Machine<E, C>, id: string): string[] {
  const out: string[] = [];
  let s: string | undefined = id;
  while (s) {
    out.unshift(s);
    s = m.states[s]!.parent;
  }
  return out;
}

function drill<E extends string, C>(m: Machine<E, C>, id: string, log: string[]): string {
  let s = id;
  while (m.states[s]!.initial) {
    s = m.states[s]!.initial!;
    const d = m.states[s]!;
    if (d.entry) log.push(`entra em ${d.label}: ${d.entry}`);
  }
  return s;
}

export function start<E extends string, C>(m: Machine<E, C>): { leaf: string; log: string[] } {
  const log: string[] = [];
  for (const s of path(m, m.initial)) {
    const d = m.states[s]!;
    if (d.entry) log.push(`entra em ${d.label}: ${d.entry}`);
  }
  return { leaf: drill(m, m.initial, log), log };
}

export interface StepResult {
  leaf: string;
  log: string[];
  handledBy?: string;
  ignored: boolean;
}

export function dispatch<E extends string, C>(
  m: Machine<E, C>,
  leaf: string,
  ev: E,
  ctx: C,
): StepResult {
  const log: string[] = [];
  const chain = path(m, leaf).reverse();
  for (const s of chain) {
    const t = m.states[s]!.on?.[ev];
    if (!t) continue;
    if (t.guard && !t.guard(ctx)) {
      log.push(`${m.states[s]!.label}: ${ev} barrado pela guarda [${t.guardLabel ?? '?'}]`);
      return { leaf, log, handledBy: s, ignored: true };
    }
    const from = path(m, leaf);
    const to = path(m, t.target);
    // Self or external transition to an ancestor: leave and re-enter it.
    let common = 0;
    while (common < from.length && common < to.length && from[common] === to[common]) common++;
    if (common === to.length) common = to.length - 1;
    for (let i = from.length - 1; i >= common; i--) {
      const d = m.states[from[i]!]!;
      if (d.exit) log.push(`sai de ${d.label}: ${d.exit}`);
    }
    if (t.action) log.push(`ação: ${t.action}`);
    for (let i = common; i < to.length; i++) {
      const d = m.states[to[i]!]!;
      if (d.entry) log.push(`entra em ${d.label}: ${d.entry}`);
    }
    return { leaf: drill(m, t.target, log), log, handledBy: s, ignored: false };
  }
  log.push(
    `${ev} ignorado: nenhum estado de ${m.states[leaf]!.label} até o topo trata esse evento`,
  );
  return { leaf, log, ignored: true };
}

/** Leaves that descend from `id` (or `id` itself if it is a leaf). */
export function leavesOf<E extends string, C>(m: Machine<E, C>, id: string): string[] {
  const kids = Object.values(m.states).filter((s) => s.parent === id);
  if (kids.length === 0) return [id];
  return kids.flatMap((k) => leavesOf(m, k.id));
}

// The coffee machine

export type CafeEvent =
  | 'LIGAR'
  | 'DESLIGAR'
  | 'TEMPERATURA_OK'
  | 'BOTAO_CAFE'
  | 'MOAGEM_FIM'
  | 'EXTRACAO_FIM'
  | 'SEM_AGUA'
  | 'AGUA_OK';

export interface CafeCtx {
  copo: boolean;
}

export const CAFE_EVENTS: readonly { id: CafeEvent; label: string }[] = [
  { id: 'LIGAR', label: 'Ligar' },
  { id: 'TEMPERATURA_OK', label: 'Água quente' },
  { id: 'BOTAO_CAFE', label: 'Botão de café' },
  { id: 'MOAGEM_FIM', label: 'Moagem terminou' },
  { id: 'EXTRACAO_FIM', label: 'Extração terminou' },
  { id: 'SEM_AGUA', label: 'Sem água' },
  { id: 'AGUA_OK', label: 'Reservatório cheio' },
  { id: 'DESLIGAR', label: 'Desligar' },
];

export const CAFE: Machine<CafeEvent, CafeCtx> = {
  initial: 'desligada',
  states: {
    desligada: { id: 'desligada', label: 'Desligada', on: { LIGAR: { target: 'ligada' } } },
    ligada: {
      id: 'ligada',
      label: 'Ligada',
      initial: 'aquecendo',
      entry: 'acende o LED de ligada',
      exit: 'desliga a resistência e apaga o LED',
      on: { DESLIGAR: { target: 'desligada' }, SEM_AGUA: { target: 'erro' } },
    },
    aquecendo: {
      id: 'aquecendo',
      label: 'Aquecendo',
      parent: 'ligada',
      entry: 'liga a resistência',
      on: { TEMPERATURA_OK: { target: 'pronta' } },
    },
    pronta: {
      id: 'pronta',
      label: 'Pronta',
      parent: 'ligada',
      entry: 'mostra "pronta" no display',
      on: {
        BOTAO_CAFE: {
          target: 'preparando',
          guard: (c) => c.copo,
          guardLabel: 'copo no lugar',
        },
      },
    },
    preparando: {
      id: 'preparando',
      label: 'Preparando',
      parent: 'ligada',
      initial: 'moendo',
      entry: 'trava a porta',
      exit: 'destrava a porta',
    },
    moendo: {
      id: 'moendo',
      label: 'Moendo',
      parent: 'preparando',
      entry: 'liga o moedor',
      exit: 'desliga o moedor',
      on: { MOAGEM_FIM: { target: 'extraindo' } },
    },
    extraindo: {
      id: 'extraindo',
      label: 'Extraindo',
      parent: 'preparando',
      entry: 'liga a bomba',
      exit: 'desliga a bomba',
      on: { EXTRACAO_FIM: { target: 'pronta', action: 'soma 1 no contador de cafés' } },
    },
    erro: {
      id: 'erro',
      label: 'Sem água',
      parent: 'ligada',
      entry: 'acende o LED vermelho',
      exit: 'apaga o LED vermelho',
      on: { AGUA_OK: { target: 'aquecendo' } },
    },
  },
};
