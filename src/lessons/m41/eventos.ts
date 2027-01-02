/**
 * Lesson 41.4: an event loop with publish and subscribe. External events
 * arrive at fixed times; each subscriber runs to completion and may publish
 * more events. One slow handler delays everyone behind it in the queue.
 */

export type Topic = 'BOTAO' | 'TICK_100MS' | 'MEDIDA' | 'SETPOINT' | 'AQUECER' | 'TELA';

export interface Handler {
  module: string;
  topic: Topic;
  costMs: number;
  publishes: Topic[];
  label: string;
}

export const MODULES = ['botao', 'sensor', 'termostato', 'aquecedor', 'display', 'log'] as const;

export function handlers(slowDisplay: boolean): Handler[] {
  return [
    {
      module: 'sensor',
      topic: 'TICK_100MS',
      costMs: 1,
      publishes: ['MEDIDA'],
      label: 'lê o último valor do sensor e publica MEDIDA',
    },
    {
      module: 'termostato',
      topic: 'MEDIDA',
      costMs: 1,
      publishes: ['AQUECER', 'TELA'],
      label: 'compara com o setpoint e publica AQUECER e TELA',
    },
    {
      module: 'log',
      topic: 'MEDIDA',
      costMs: 2,
      publishes: [],
      label: 'guarda a medida no buffer de log',
    },
    {
      module: 'termostato',
      topic: 'BOTAO',
      costMs: 1,
      publishes: ['SETPOINT', 'TELA'],
      label: 'sobe o setpoint e publica SETPOINT e TELA',
    },
    {
      module: 'aquecedor',
      topic: 'AQUECER',
      costMs: 1,
      publishes: [],
      label: 'liga ou desliga o relé',
    },
    {
      module: 'log',
      topic: 'SETPOINT',
      costMs: 2,
      publishes: [],
      label: 'registra a mudança de setpoint',
    },
    {
      module: 'display',
      topic: 'TELA',
      costMs: slowDisplay ? 45 : 1,
      publishes: [],
      label: slowDisplay
        ? 'redesenha a tela inteira pelo SPI, esperando cada byte (45 ms)'
        : 'marca a tela como suja; o DMA redesenha depois (1 ms)',
    },
  ];
}

export interface External {
  at: number;
  topic: Topic;
  source: string;
}

export const SCRIPT: readonly External[] = [
  { at: 0, topic: 'TICK_100MS', source: 'timer' },
  { at: 10, topic: 'BOTAO', source: 'botão (interrupção)' },
  { at: 30, topic: 'BOTAO', source: 'botão (interrupção)' },
  { at: 100, topic: 'TICK_100MS', source: 'timer' },
  { at: 105, topic: 'BOTAO', source: 'botão (interrupção)' },
];

export interface Processed {
  topic: Topic;
  posted: number;
  start: number;
  end: number;
  by: string[];
  latency: number;
  origin: string;
}

export interface LoopResult {
  processed: Processed[];
  maxQueue: number;
  worstButtonLatency: number;
  buttonLimitMs: number;
}

export const BUTTON_LIMIT_MS = 20;

export function runLoop(slowDisplay: boolean): LoopResult {
  const hs = handlers(slowDisplay);
  const queue: { topic: Topic; posted: number; origin: string }[] = [];
  const ext = [...SCRIPT].sort((a, b) => a.at - b.at);
  let t = 0;
  let maxQueue = 0;
  const processed: Processed[] = [];
  let i = 0;
  while (i < ext.length || queue.length) {
    // Interrupts post external events whenever their time comes, even mid-handler.
    while (i < ext.length && ext[i]!.at <= t) {
      queue.push({ topic: ext[i]!.topic, posted: ext[i]!.at, origin: ext[i]!.source });
      i++;
    }
    maxQueue = Math.max(maxQueue, queue.length);
    if (!queue.length) {
      t = ext[i]!.at;
      continue;
    }
    const ev = queue.shift()!;
    const subs = hs.filter((h) => h.topic === ev.topic);
    const start = t;
    for (const h of subs) {
      t += h.costMs;
      for (const p of h.publishes) queue.push({ topic: p, posted: t, origin: h.module });
    }
    processed.push({
      topic: ev.topic,
      posted: ev.posted,
      start,
      end: t,
      by: subs.map((s) => s.module),
      latency: start - ev.posted,
      origin: ev.origin,
    });
  }
  const worst = Math.max(0, ...processed.filter((p) => p.topic === 'BOTAO').map((p) => p.latency));
  return { processed, maxQueue, worstButtonLatency: worst, buttonLimitMs: BUTTON_LIMIT_MS };
}
