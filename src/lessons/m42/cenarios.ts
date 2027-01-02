/**
 * The systems simulated in each lesson of module 42, built on rtos.ts.
 */
import type { SystemDef, TaskDef } from './rtos';

// 42.1: superloop versus tasks

export interface LoopPart {
  name: string;
  ms: number;
}

export const LOOP_PARTS: readonly LoopPart[] = [
  { name: 'ler o sensor (I2C e espera da medida)', ms: 30 },
  { name: 'desenhar o display', ms: 20 },
  { name: 'atender a comunicação', ms: 15 },
  { name: 'ler o botão e reagir', ms: 1 },
];

/** Worst wait for the button in a superloop: a press just after it was checked waits a full turn. */
export function superloopWorst(parts: readonly LoopPart[] = LOOP_PARTS): number {
  return parts.reduce((s, p) => s + p.ms, 0);
}

export function rtosSystem(buttonPrio: number): SystemDef {
  return {
    duration: 120,
    timeSlicing: true,
    tasks: [
      {
        id: 'botao',
        name: 'Botão',
        prio: buttonPrio,
        program: [{ k: 'wait' }, { k: 'run', ms: 1 }],
      },
      {
        id: 'sensor',
        name: 'Sensor',
        prio: 3,
        period: 60,
        program: [
          { k: 'run', ms: 4 },
          { k: 'delay', ms: 16 },
          { k: 'run', ms: 10 },
        ],
      },
      { id: 'display', name: 'Display', prio: 2, period: 60, program: [{ k: 'run', ms: 20 }] },
      {
        id: 'com',
        name: 'Comunicação',
        prio: 2,
        period: 60,
        offset: 5,
        program: [{ k: 'run', ms: 15 }],
      },
    ],
    isrs: [{ name: 'EXTI do botão', at: [7, 33, 71], does: { k: 'notify', task: 'botao' } }],
  };
}

// 42.2: the live scheduler

export interface LiveTask {
  id: string;
  name: string;
  prio: number;
  period: number;
  c: number;
}

export const LIVE_DEFAULT: readonly LiveTask[] = [
  { id: 'a', name: 'Controle', prio: 3, period: 10, c: 2 },
  { id: 'b', name: 'Sensor', prio: 2, period: 20, c: 5 },
  { id: 'c', name: 'Display', prio: 1, period: 40, c: 10 },
];

export function liveSystem(
  ts: readonly LiveTask[],
  timeSlicing: boolean,
  busyLoop = false,
): SystemDef {
  const tasks: TaskDef[] = ts.map((x) => ({
    id: x.id,
    name: x.name,
    prio: x.prio,
    period: x.period,
    program: [{ k: 'run', ms: x.c }],
  }));
  if (busyLoop)
    tasks.push({ id: 'log', name: 'Log (sem pausa)', prio: 1, program: [{ k: 'run', ms: 1 }] });
  return { duration: 80, timeSlicing, tasks };
}

// 42.3: periodic tasks and deadlines

export interface PeriodicSpec {
  id: string;
  name: string;
  period: number;
  c: number;
}

export const PERIODIC_DEFAULT: readonly PeriodicSpec[] = [
  { id: 'motor', name: 'Controle do motor', period: 5, c: 1 },
  { id: 'sensor', name: 'Leitura do sensor', period: 10, c: 3 },
  { id: 'rede', name: 'Rede', period: 20, c: 5 },
];

export function periodicSystem(ts: readonly PeriodicSpec[], rateMonotonic: boolean): SystemDef {
  const sorted = [...ts].sort((a, b) => a.period - b.period);
  return {
    duration: 60,
    tasks: ts.map((x) => {
      const rank = sorted.indexOf(x);
      const prio = rateMonotonic ? ts.length - rank : rank + 1;
      return { id: x.id, name: x.name, prio, period: x.period, program: [{ k: 'run', ms: x.c }] };
    }),
  };
}

// 42.4: a queue between a sensor and the flash writer

export function queueSystem(
  cap: number,
  writeMs: number,
  block: boolean,
  eraseEvery: number,
): SystemDef {
  const writer: TaskDef = {
    id: 'grava',
    name: 'Gravação',
    prio: 1,
    program: [
      { k: 'recv', q: 'medidas' },
      { k: 'run', ms: writeMs },
    ],
  };
  const eraser: TaskDef = {
    id: 'apaga',
    name: 'Apagar setor',
    prio: 1,
    period: eraseEvery,
    offset: 20,
    program: [{ k: 'run', ms: 45, label: 'apaga um setor' }],
  };
  return {
    duration: 150,
    timeSlicing: false,
    queues: { medidas: { cap } },
    tasks: [
      {
        id: 'sensor',
        name: 'Sensor',
        prio: 3,
        period: 10,
        program: [
          { k: 'run', ms: 1 },
          { k: 'send', q: 'medidas', timeout: block ? 5 : 0 },
        ],
      },
      writer,
      eraser,
    ],
  };
}

// 42.5: priority inversion

export function inversionSystem(inherit: boolean): SystemDef {
  return {
    duration: 30,
    mutexes: { spi: { inherit } },
    tasks: [
      {
        id: 'alta',
        name: 'Alta: controle',
        prio: 3,
        period: 30,
        offset: 2,
        program: [
          { k: 'lock', mtx: 'spi' },
          { k: 'run', ms: 2 },
          { k: 'unlock', mtx: 'spi' },
        ],
      },
      {
        id: 'media',
        name: 'Média: rádio',
        prio: 2,
        period: 30,
        offset: 3,
        program: [{ k: 'run', ms: 12 }],
      },
      {
        id: 'baixa',
        name: 'Baixa: registro',
        prio: 1,
        period: 30,
        program: [
          { k: 'lock', mtx: 'spi' },
          { k: 'run', ms: 4 },
          { k: 'unlock', mtx: 'spi' },
        ],
      },
    ],
  };
}

// 42.6: an interrupt hands work to a task

export function isrSystem(handlerPrio: number, useNotify: boolean): SystemDef {
  return {
    duration: 60,
    timeSlicing: true,
    sems: { rx: { initial: 0, max: 1 } },
    tasks: [
      {
        id: 'trata',
        name: 'Tratador do rádio',
        prio: handlerPrio,
        program: useNotify
          ? [{ k: 'wait' }, { k: 'run', ms: 2 }]
          : [
              { k: 'take', sem: 'rx' },
              { k: 'run', ms: 2 },
            ],
      },
      { id: 'calc', name: 'Cálculo', prio: 2, period: 20, program: [{ k: 'run', ms: 8 }] },
      { id: 'tela', name: 'Tela', prio: 1, period: 30, program: [{ k: 'run', ms: 12 }] },
    ],
    isrs: [
      {
        name: 'IRQ do rádio',
        at: [3, 24, 41],
        does: useNotify ? { k: 'notify', task: 'trata' } : { k: 'give', sem: 'rx' },
      },
    ],
  };
}

// 42.8: three broken firmwares

export type Broken = 'deadlock' | 'fome' | 'corrida';

export function brokenSystem(b: Broken, fixed: boolean): SystemDef {
  if (b === 'deadlock')
    return {
      duration: 40,
      mutexes: { i2c: { inherit: true }, flash: { inherit: true } },
      tasks: [
        {
          id: 'registro',
          name: 'Registro',
          prio: 2,
          offset: 0,
          program: [
            { k: 'lock', mtx: 'i2c' },
            { k: 'run', ms: 3 },
            { k: 'lock', mtx: 'flash' },
            { k: 'run', ms: 2 },
            { k: 'unlock', mtx: 'flash' },
            { k: 'unlock', mtx: 'i2c' },
            { k: 'delay', ms: 10 },
          ],
        },
        {
          id: 'config',
          name: 'Configuração',
          prio: 3,
          program: [
            { k: 'delay', ms: 1 },
            ...(fixed
              ? ([
                  { k: 'lock', mtx: 'i2c' },
                  { k: 'lock', mtx: 'flash' },
                ] as const)
              : ([
                  { k: 'lock', mtx: 'flash' },
                  { k: 'run', ms: 1 },
                  { k: 'lock', mtx: 'i2c' },
                ] as const)),
            { k: 'run', ms: 2 },
            { k: 'unlock', mtx: 'i2c' },
            { k: 'unlock', mtx: 'flash' },
            { k: 'delay', ms: 12 },
          ],
        },
        { id: 'tela', name: 'Tela', prio: 1, period: 10, program: [{ k: 'run', ms: 2 }] },
      ],
    };
  if (b === 'fome')
    return {
      duration: 40,
      tasks: [
        {
          id: 'rede',
          name: 'Rede',
          prio: 3,
          program: fixed
            ? [
                { k: 'recv', q: 'pacotes', timeout: 10 },
                { k: 'run', ms: 1 },
              ]
            : [{ k: 'run', ms: 1, label: 'confere se chegou pacote' }],
        },
        { id: 'controle', name: 'Controle', prio: 2, period: 10, program: [{ k: 'run', ms: 2 }] },
        {
          id: 'watchdog',
          name: 'Alimenta o watchdog',
          prio: 1,
          period: 20,
          program: [{ k: 'run', ms: 1 }],
        },
      ],
      queues: { pacotes: { cap: 4 } },
    };
  return {
    duration: 40,
    timeSlicing: true,
    vars: { contador: 0 },
    mutexes: { m: { inherit: true } },
    tasks: ['a', 'b'].map((id, i) => ({
      id,
      name: i === 0 ? 'Pulsos do sensor A' : 'Pulsos do sensor B',
      prio: 2,
      program: [
        ...(fixed ? ([{ k: 'lock', mtx: 'm' }] as const) : []),
        { k: 'read', v: 'contador' },
        { k: 'run', ms: 1, label: 'contador + 1' },
        { k: 'write', v: 'contador' },
        ...(fixed ? ([{ k: 'unlock', mtx: 'm' }] as const) : []),
        { k: 'delay', ms: 1 },
      ],
    })),
  };
}
