/**
 * Lesson 46.5: what a Cortex-M does, in hardware, when an interrupt arrives:
 * stacking, EXC_RETURN, tail-chaining and late arrival, MSP and PSP, and
 * lazy FPU stacking. Cycle counts are the Cortex-M3/M4 figures.
 */

export type ExcScenario = 'simples' | 'psp' | 'encadeada' | 'tardia' | 'fpu';

export const SCENARIOS: readonly { id: ExcScenario; name: string; story: string }[] = [
  {
    id: 'simples',
    name: 'Uma interrupção',
    story: 'O laço principal roda (modo thread, pilha MSP) e chega a interrupção do timer.',
  },
  {
    id: 'psp',
    name: 'Dentro de uma tarefa do RTOS',
    story:
      'Uma tarefa do FreeRTOS roda com a própria pilha (PSP) quando chega a interrupção da UART.',
  },
  {
    id: 'encadeada',
    name: 'Duas em seguida',
    story: 'Durante o tratador do timer, a UART pede interrupção. Ela espera o timer terminar.',
  },
  {
    id: 'tardia',
    name: 'A mais urgente chega atrasada',
    story: 'O timer chega; enquanto o processador empilha, chega a do ADC, de prioridade maior.',
  },
  {
    id: 'fpu',
    name: 'Com a FPU em uso',
    story: 'O laço principal usa ponto flutuante quando chega a interrupção do timer.',
  },
];

export const FRAME_NAMES = ['r0', 'r1', 'r2', 'r3', 'r12', 'lr', 'pc', 'xPSR'] as const;

export interface ExcEvent {
  cycle: number;
  text: string;
  kind: 'hw' | 'sw';
}

export interface ExcResult {
  events: ExcEvent[];
  frame: { name: string; addr: number; value: number }[];
  excReturn: number;
  stack: 'MSP' | 'PSP';
  spBefore: number;
  spAfter: number;
  totalOverhead: number;
  frameWords: number;
}

const REGS = {
  r0: 0x00000005,
  r1: 0x20000040,
  r2: 0x00000000,
  r3: 0x0000002a,
  r12: 0x00000000,
  lr: 0x080001c5,
  pc: 0x08000212,
  xPSR: 0x21000000,
};

export function exception(sc: ExcScenario): ExcResult {
  const psp = sc === 'psp';
  const fpu = sc === 'fpu';
  const spBefore = psp ? 0x20001f80 : 0x20003ff0;
  const words = fpu ? 26 : 8;
  const spAfter = spBefore - 4 * words;
  const frame = FRAME_NAMES.map((n, i) => ({
    name: n,
    addr: spAfter + 4 * i,
    value: REGS[n],
  }));
  const excReturn = psp ? 0xfffffffd : fpu ? 0xffffffe9 : 0xfffffff9;
  const ev: ExcEvent[] = [];
  const add = (cycle: number, text: string, kind: ExcEvent['kind'] = 'hw') =>
    ev.push({ cycle, text, kind });
  const first = sc === 'tardia' ? 'ADC' : sc === 'psp' ? 'UART' : 'timer';
  add(
    0,
    `O pedido da interrupção ${sc === 'tardia' ? 'do timer' : `do ${first}`} chega ao NVIC, com prioridade maior que a do código atual.`,
  );
  add(
    1,
    `O hardware empilha r0 a r3, r12, lr, pc e xPSR na ${psp ? 'PSP' : 'MSP'}${fpu ? ', e reserva espaço para s0 a s15 e o FPSCR (empilhamento preguiçoso)' : ''}: ${words} palavras, de ${hex(spBefore)} para ${hex(spAfter)}.`,
  );
  if (sc === 'tardia')
    add(
      4,
      'No meio do empilhamento chega a do ADC, mais urgente. O empilhamento continua o mesmo, mas o vetor buscado passa a ser o do ADC.',
    );
  add(1, 'Em paralelo, busca o endereço do tratador na tabela de vetores.');
  add(
    12,
    `Entra no tratador ${sc === 'tardia' ? 'do ADC' : `do ${first}`}, em modo handler, sempre com a MSP. O LR recebe ${hex(excReturn)} (EXC_RETURN).`,
  );
  if (fpu)
    add(
      12,
      'Se o tratador não usar a FPU, os registradores de ponto flutuante nunca são copiados: o espaço fica reservado, e só.',
      'hw',
    );
  add(12, 'O tratador roda. É código C comum; o compilador não precisa de nada especial.', 'sw');
  let t = 42;
  add(
    t,
    `O tratador termina com bx lr. Como o LR vale ${hex(excReturn)}, o processador entende que é uma volta de exceção.`,
    'sw',
  );
  let overhead = 12;
  if (sc === 'encadeada' || sc === 'tardia') {
    const second = sc === 'encadeada' ? 'UART' : 'timer';
    add(
      t,
      `Há outra pendente (a do ${second}). Em vez de desempilhar e empilhar de novo, o processador encadeia: só busca o novo vetor.`,
    );
    t += 6;
    overhead += 6;
    add(t, `Entra no tratador do ${second} 6 ciclos depois.`);
    add(t, `O tratador do ${second} roda.`, 'sw');
    t += 24;
    add(t, `O tratador do ${second} termina com bx lr.`, 'sw');
  }
  add(
    t + 1,
    `Desempilha as ${words} palavras (${fpu ? 'e os registradores de ponto flutuante, se foram salvos' : 'r0 a r3, r12, lr, pc, xPSR'}) e volta à instrução interrompida em ${hex(REGS.pc)}.`,
  );
  overhead += 10;
  add(
    t + 10,
    `De volta ao ${psp ? 'código da tarefa, com a PSP' : 'laço principal'}, como se nada tivesse acontecido.`,
  );
  return {
    events: ev,
    frame,
    excReturn,
    stack: psp ? 'PSP' : 'MSP',
    spBefore,
    spAfter,
    totalOverhead: overhead,
    frameWords: words,
  };
}

export const hex = (v: number) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
