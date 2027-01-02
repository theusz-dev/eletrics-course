/**
 * Lesson 49.3: a fixed-priority scheduler in the style of the Zephyr kernel,
 * 1 ms per step. Lower number = higher priority; a negative priority is a
 * cooperative thread, which is never preempted once it runs. The sensor
 * thread puts one reading per period in a k_msgq; the radio thread drains the
 * queue each time it runs.
 */

/** The sensor must be read within 10 ms of its timer. */
export const PRAZO_SENSOR = 10;

export interface ThreadSpec {
  id: 'sensor' | 'filtro' | 'radio';
  nome: string;
  periodo: number;
  custo: number;
  prioridade: number;
}

export interface Opcoes {
  threads: ThreadSpec[];
  filaMax: number;
  duracao?: number;
}

export interface Resultado {
  /** Which thread ran in each millisecond (null: idle thread, CPU sleeps). */
  linha: (ThreadSpec['id'] | null)[];
  /** Worst response time (release to finish) per thread, in ms. */
  pior: Record<ThreadSpec['id'], number>;
  /** Jobs that finished after the next release. */
  perdidos: Record<ThreadSpec['id'], number>;
  /** Readings dropped because the queue was full. */
  descartadas: number;
  filaPico: number;
  ocioso: number;
}

export const PADRAO: ThreadSpec[] = [
  { id: 'sensor', nome: 'sensor', periodo: 100, custo: 4, prioridade: 5 },
  { id: 'filtro', nome: 'filtro', periodo: 250, custo: 60, prioridade: 8 },
  { id: 'radio', nome: 'rádio', periodo: 1000, custo: 45, prioridade: 7 },
];

interface Job {
  id: ThreadSpec['id'];
  liberado: number;
  falta: number;
  prioridade: number;
}

export function simular({ threads, filaMax, duracao = 2000 }: Opcoes): Resultado {
  const linha: Resultado['linha'] = [];
  const pior = { sensor: 0, filtro: 0, radio: 0 };
  const perdidos = { sensor: 0, filtro: 0, radio: 0 };
  let prontos: Job[] = [];
  let rodando: Job | null = null;
  let fila = 0;
  let filaPico = 0;
  let descartadas = 0;
  let ocioso = 0;

  for (let t = 0; t < duracao; t++) {
    for (const th of threads) {
      if (t % th.periodo === 0) {
        const antigo =
          prontos.find((j) => j.id === th.id) ?? (rodando?.id === th.id ? rodando : null);
        if (antigo) perdidos[th.id]++;
        else prontos.push({ id: th.id, liberado: t, falta: th.custo, prioridade: th.prioridade });
      }
    }
    // Choose: a running cooperative thread keeps the CPU; otherwise highest priority.
    const coop = rodando && rodando.prioridade < 0;
    if (!coop) {
      const todos: Job[] = rodando ? [rodando, ...prontos] : prontos;
      todos.sort((a, b) => a.prioridade - b.prioridade || a.liberado - b.liberado);
      const escolhido: Job | null = todos[0] ?? null;
      if (escolhido !== rodando) {
        if (rodando) prontos.push(rodando);
        prontos = prontos.filter((j) => j !== escolhido);
        rodando = escolhido;
        if (
          rodando &&
          rodando.id === 'radio' &&
          rodando.falta === threads.find((x) => x.id === 'radio')!.custo
        )
          fila = 0; // k_msgq_get until empty, at the start of the job
      }
    }
    if (!rodando) {
      linha.push(null);
      ocioso++;
      continue;
    }
    linha.push(rodando.id);
    rodando.falta--;
    if (rodando.falta === 0) {
      const resp = t + 1 - rodando.liberado;
      if (resp > pior[rodando.id]) pior[rodando.id] = resp;
      if (rodando.id === 'sensor') {
        if (fila < filaMax) fila++;
        else descartadas++;
        if (fila > filaPico) filaPico = fila;
      }
      rodando = null;
    }
  }
  return { linha, pior, perdidos, descartadas, filaPico, ocioso };
}

/** Group the per-ms line into runs for drawing. */
export function trechos(linha: Resultado['linha']) {
  const out: { id: ThreadSpec['id'] | null; inicio: number; fim: number }[] = [];
  linha.forEach((id, t) => {
    const last = out[out.length - 1];
    if (last && last.id === id) last.fim = t + 1;
    else out.push({ id, inicio: t, fim: t + 1 });
  });
  return out;
}
