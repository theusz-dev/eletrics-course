/**
 * Lesson 42.9: a data logger in five tasks, and five boards with one RTOS
 * defect each.
 */
import { simulate, type Op, type SimResult, type SystemDef } from './rtos';

export type LoggerBug = 'nenhum' | 'prioridade' | 'fila' | 'heranca' | 'fome' | 'ordem';

export function loggerSystem(bug: LoggerBug): SystemDef {
  const comLocks: Op[] =
    bug === 'ordem'
      ? [
          { k: 'lock', mtx: 'i2c' },
          { k: 'run', ms: 5, label: 'lê a hora e a calibração' },
          { k: 'lock', mtx: 'spi' },
        ]
      : [
          { k: 'lock', mtx: 'spi' },
          { k: 'lock', mtx: 'i2c' },
          { k: 'run', ms: 5, label: 'lê a hora e a calibração' },
        ];
  return {
    duration: 220,
    timeSlicing: false,
    queues: { medidas: { cap: 4 }, filtradas: { cap: bug === 'fila' ? 1 : 4 } },
    mutexes: { spi: { inherit: bug !== 'heranca' }, i2c: { inherit: true } },
    vars: { medidas: 0, gravados: 0, enviados: 0 },
    tasks: [
      {
        id: 'sensor',
        name: 'Sensor',
        prio: 5,
        period: 80,
        program: [
          { k: 'run', ms: 1, label: 'lê a FIFO do acelerômetro: 4 amostras' },
          ...[0, 1, 2, 3].flatMap((): Op[] => [
            { k: 'send', q: 'medidas', timeout: 0 },
            { k: 'read', v: 'medidas' },
            { k: 'write', v: 'medidas' },
          ]),
        ],
      },
      {
        id: 'filtro',
        name: 'Filtro',
        prio: 4,
        program: [
          { k: 'recv', q: 'medidas' },
          { k: 'run', ms: 2 },
          { k: 'send', q: 'filtradas', timeout: 0 },
        ],
      },
      {
        id: 'grava',
        name: 'Gravação',
        prio: bug === 'prioridade' ? 6 : 3,
        program: [
          { k: 'recv', q: 'filtradas' },
          { k: 'lock', mtx: 'spi' },
          { k: 'lock', mtx: 'i2c' },
          { k: 'run', ms: 1, label: 'carimba a hora' },
          { k: 'unlock', mtx: 'i2c' },
          { k: 'run', ms: bug === 'prioridade' ? 24 : 3, label: 'grava na flash' },
          { k: 'unlock', mtx: 'spi' },
          { k: 'read', v: 'gravados' },
          { k: 'write', v: 'gravados' },
        ],
      },
      bug === 'fome'
        ? {
            id: 'tela',
            name: 'Tela',
            prio: 2,
            program: [{ k: 'run', ms: 1, label: 'confere se o botão mudou' }],
          }
        : {
            id: 'tela',
            name: 'Tela',
            prio: 2,
            period: 40,
            offset: 10,
            program: [{ k: 'run', ms: 8 }],
          },
      {
        id: 'com',
        name: 'Comunicação',
        prio: 1,
        period: 200,
        offset: 76,
        program: [
          ...comLocks,
          { k: 'unlock', mtx: 'i2c' },
          { k: 'run', ms: 6, label: 'lê o lote da flash' },
          { k: 'unlock', mtx: 'spi' },
          { k: 'run', ms: 30, label: 'envia o lote pela rede' },
          { k: 'read', v: 'enviados' },
          { k: 'write', v: 'enviados' },
        ],
      },
    ],
  };
}

export interface LoggerSummary {
  res: SimResult;
  measured: number;
  saved: number;
  sent: number;
  misses: number;
  drops: number;
  stuck: string[];
  /** Longest wait of the flash writer for the SPI mutex, in ms. */
  spiWait: number;
}

export function runLogger(bug: LoggerBug): LoggerSummary {
  const res = simulate(loggerSystem(bug));
  return {
    res,
    measured: res.vars.medidas ?? 0,
    saved: res.vars.gravados ?? 0,
    sent: res.vars.enviados ?? 0,
    misses: res.misses.length,
    drops: Object.values(res.drops).reduce((a, b) => a + b, 0),
    stuck: res.stuck,
    spiWait: res.mutexWait.grava ?? 0,
  };
}

export interface LoggerCase {
  bug: Exclude<LoggerBug, 'nenhum'>;
  board: number;
  complaint: string;
  options: readonly string[];
  answer: number;
  explain: string;
}

export const LOGGER_CASES: readonly LoggerCase[] = [
  {
    bug: 'prioridade',
    board: 1,
    complaint: 'Algumas medidas somem do arquivo, e a tela engasga de vez em quando.',
    options: [
      'O acelerômetro está perdendo amostras',
      'A Gravação ficou com prioridade acima do Filtro e do Sensor e, com escritas de 24 ms, não deixa o Filtro esvaziar a fila de medidas',
      'A fila de medidas é pequena demais',
    ],
    answer: 1,
    explain:
      'Na linha do tempo, a Gravação ocupa a CPU por 24 ms seguidos, quatro vezes por rajada. O Filtro fica pronto sem rodar, a fila de medidas enche e transborda. Prioridade segue o prazo: quem tem o prazo mais curto fica no topo.',
  },
  {
    bug: 'fila',
    board: 2,
    complaint:
      'A cada rajada do acelerômetro, só uma ou duas das quatro amostras chegam ao arquivo.',
    options: [
      'A fila entre o Filtro e a Gravação tem 1 posição; o Filtro produz 4 itens em 8 ms e a Gravação, mais lenta, não acompanha',
      'O acelerômetro manda amostras repetidas',
      'O Filtro descarta amostras parecidas',
    ],
    answer: 0,
    explain:
      'O Filtro tem prioridade maior e processa as 4 amostras da rajada antes de a Gravação rodar. Com 1 posição, 3 itens são descartados. Dimensione a fila pela maior rajada: 4 posições.',
  },
  {
    bug: 'heranca',
    board: 3,
    complaint: 'De vez em quando, a gravação demora o dobro para conseguir o SPI.',
    options: [
      'A memória flash está se desgastando',
      'O mutex do SPI foi criado como semáforo binário, sem herança de prioridade, e a Tela passa na frente da Comunicação enquanto ela segura o SPI',
      'A Gravação tem prioridade baixa demais',
    ],
    answer: 1,
    explain:
      'Inversão de prioridade: a Gravação (3) espera a Comunicação (1), que é interrompida pela Tela (2). A espera pelo SPI sobe de 7 para 15 ms. Com um mutex de verdade, a Comunicação herda a prioridade 3 enquanto segura o SPI, e a Tela não entra no meio.',
  },
  {
    bug: 'fome',
    board: 4,
    complaint: 'As medidas são gravadas, mas nunca chegam ao servidor.',
    options: [
      'O Wi-Fi está desligado',
      'A Tela virou um laço que confere o botão sem nunca bloquear, e a Comunicação, com prioridade menor, nunca roda',
      'A fila de envio está cheia',
    ],
    answer: 1,
    explain:
      'Na linha do tempo, a Tela ocupa todo o tempo livre e a Comunicação nunca sai de "pronta". Uma tarefa que consulta sem bloquear mata de fome todas as de prioridade menor. Use uma notificação do botão, ou vTaskDelay no laço.',
  },
  {
    bug: 'ordem',
    board: 5,
    complaint:
      'Depois do primeiro envio, o registrador para de gravar. O sensor e a tela continuam funcionando.',
    options: [
      'Um deadlock: a Comunicação pega o I2C e depois o SPI; a Gravação pega o SPI e depois o I2C',
      'O watchdog reiniciou o equipamento',
      'A memória flash encheu',
    ],
    answer: 0,
    explain:
      'Cada uma segura um mutex e espera o outro, para sempre. As medidas continuam chegando e a fila transborda. Regra: todas as tarefas pegam os mutex na mesma ordem. E toda espera por mutex tem tempo limite, para o erro aparecer no log em vez de travar em silêncio.',
  },
];
