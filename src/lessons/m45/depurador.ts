/**
 * Lesson 45.2: a GDB session over SWD on a small firmware that ends in a
 * HardFault. A string copied into a struct overflows its 8-byte field and
 * overwrites the pointer stored next to it with the ASCII bytes "ERNA"; the
 * next write through that pointer goes to an address with nothing behind it.
 *
 * The program runs through fixed stop points; `executar` answers each debugger
 * command with the lines GDB would print. Addresses and register values are
 * the ones a GCC build for a Cortex-M4 would plausibly produce, rounded to
 * keep them readable. Pure; tested in m45.test.ts.
 */

export const PROGRAMA = `typedef struct {
    char     nome[8];
    uint8_t *saida;
} canal_t;

static uint8_t buffer_tx[16];
static canal_t canal = { "", buffer_tx };

void canal_renomear(const char *novo) {
    strcpy(canal.nome, novo);
}

void canal_enviar(uint8_t b) {
    *canal.saida = b;
}

int main(void) {
    canal_renomear("SENSOR");
    canal_enviar(0x01);
    canal_renomear("TEMP_EXTERNA");
    canal_enviar(0x02);
    for (;;) { }
}`;

export const END_CANAL = 0x20000000;
export const END_BUFFER_TX = 0x20000010;
/** "ERNA" read as a little-endian uint32_t. */
export const PONTEIRO_CORROMPIDO = 0x414e5245;

/** Stop points, in execution order. */
export type Ponto = 'inicio' | 'break-1' | 'watch' | 'break-2' | 'hardfault';

const ORDEM: Ponto[] = ['inicio', 'break-1', 'watch', 'break-2', 'hardfault'];

/** Line of PROGRAMA shown as current at each stop (1-based). */
export const LINHA: Record<Ponto, number> = {
  inicio: 18,
  'break-1': 14,
  watch: 10,
  'break-2': 14,
  hardfault: 14,
};

export interface Estado {
  ponto: Ponto;
  breakpoint: boolean;
  watchpoint: boolean;
}

export const ESTADO_INICIAL: Estado = { ponto: 'inicio', breakpoint: false, watchpoint: false };

export type Comando = 'break' | 'watch' | 'continue' | 'bt' | 'print' | 'x' | 'falha' | 'reset';

export const TEXTO_DO_COMANDO: Record<Comando, string> = {
  break: 'break canal_enviar',
  watch: 'watch canal.saida',
  continue: 'continue',
  bt: 'bt',
  print: 'print canal',
  x: 'x/12xb &canal',
  falha: 'info registers (e os registradores de falha)',
  reset: 'monitor reset halt',
};

const hex8 = (n: number) => `0x${(n >>> 0).toString(16).padStart(8, '0')}`;
const hex2 = (n: number) => `0x${n.toString(16).padStart(2, '0')}`;

/** The 12 bytes of `canal` at a stop point. */
export function bytesDoCanal(p: Ponto): number[] {
  const i = ORDEM.indexOf(p);
  const nome = i === 0 ? '' : i < 2 ? 'SENSOR' : 'TEMP_EXT';
  const bytes = Array.from({ length: 8 }, (_, k) => (k < nome.length ? nome.charCodeAt(k) : 0));
  const ptr = i < 2 ? END_BUFFER_TX : PONTEIRO_CORROMPIDO;
  for (let k = 0; k < 4; k++) bytes.push((ptr >>> (8 * k)) & 0xff);
  return bytes;
}

/** The pointer stored in `canal.saida` (little endian). */
export function ponteiroSaida(p: Ponto): number {
  const b = bytesDoCanal(p);
  return (b[8]! | (b[9]! << 8) | (b[10]! << 16) | (b[11]! << 24)) >>> 0;
}

/** Cortex-M memory map regions, as the lesson explains them. */
export function regiao(addr: number): string {
  const a = addr >>> 0;
  if (a < 0x20000000) return 'código (flash)';
  if (a < 0x20000000 + 128 * 1024) return 'SRAM (os 128 KiB do chip)';
  if (a < 0x40000000) return 'região da SRAM, além do fim da memória que o chip tem';
  if (a < 0x60000000) return 'região dos periféricos, num endereço sem periférico';
  if (a < 0xe0000000) return 'memória externa, que esta placa não tem';
  return 'periféricos do núcleo e do sistema';
}

/** Bits of CFSR (MMFSR, BFSR, UFSR) with their meaning in pt-BR. */
const CFSR_BITS: { bit: number; nome: string; significado: string }[] = [
  { bit: 0, nome: 'IACCVIOL', significado: 'a MPU barrou a busca de uma instrução' },
  { bit: 1, nome: 'DACCVIOL', significado: 'a MPU barrou um acesso a dado' },
  { bit: 7, nome: 'MMARVALID', significado: 'MMFAR tem o endereço do acesso barrado' },
  { bit: 8, nome: 'IBUSERR', significado: 'erro de barramento ao buscar uma instrução' },
  {
    bit: 9,
    nome: 'PRECISERR',
    significado: 'erro de barramento preciso: a instrução que falhou é a do PC empilhado',
  },
  {
    bit: 10,
    nome: 'IMPRECISERR',
    significado: 'erro de barramento impreciso: a culpada já passou (escrita com buffer)',
  },
  { bit: 11, nome: 'UNSTKERR', significado: 'falha ao desempilhar na volta de uma exceção' },
  { bit: 12, nome: 'STKERR', significado: 'falha ao empilhar: a pilha apontava para o nada' },
  { bit: 15, nome: 'BFARVALID', significado: 'BFAR tem o endereço que causou o erro' },
  { bit: 16, nome: 'UNDEFINSTR', significado: 'instrução indefinida' },
  {
    bit: 17,
    nome: 'INVSTATE',
    significado: 'estado inválido (pulo para endereço sem o bit Thumb)',
  },
  { bit: 18, nome: 'INVPC', significado: 'endereço de retorno de exceção inválido' },
  { bit: 19, nome: 'NOCP', significado: 'coprocessador ausente ou desligado (FPU sem habilitar)' },
  { bit: 24, nome: 'UNALIGNED', significado: 'acesso desalinhado com a trava ligada' },
  { bit: 25, nome: 'DIVBYZERO', significado: 'divisão por zero com a trava ligada' },
];

export function decodificarCfsr(cfsr: number): { nome: string; significado: string }[] {
  return CFSR_BITS.filter((b) => (cfsr >>> b.bit) & 1).map(({ nome, significado }) => ({
    nome,
    significado,
  }));
}

export const CFSR_NA_FALHA = 0x00008200;
export const HFSR_NA_FALHA = 0x40000000;
export const PC_NA_FALHA = 0x0800024a;

function proximo(e: Estado): Ponto {
  let i = ORDEM.indexOf(e.ponto);
  if (e.ponto === 'hardfault') return 'hardfault';
  for (i++; i < ORDEM.length; i++) {
    const p = ORDEM[i]!;
    if ((p === 'break-1' || p === 'break-2') && e.breakpoint) return p;
    if (p === 'watch' && e.watchpoint) return p;
    if (p === 'hardfault') return p;
  }
  return 'hardfault';
}

function parada(p: Ponto): string[] {
  switch (p) {
    case 'break-1':
      return [
        '',
        "Breakpoint 1, canal_enviar (b=1 '\\001') at src/main.c:14",
        '14	    *canal.saida = b;',
      ];
    case 'break-2':
      return [
        '',
        "Breakpoint 1, canal_enviar (b=2 '\\002') at src/main.c:14",
        '14	    *canal.saida = b;',
      ];
    case 'watch':
      return [
        '',
        'Hardware watchpoint 2: canal.saida',
        '',
        `Old value = (uint8_t *) ${hex8(END_BUFFER_TX)} <buffer_tx>`,
        `New value = (uint8_t *) ${hex8(PONTEIRO_CORROMPIDO)}`,
        'strcpy () at libc/string/strcpy.c',
      ];
    case 'hardfault':
      return [
        '',
        'Program received signal SIGTRAP, Trace/breakpoint trap.',
        'HardFault_Handler () at src/falhas.c:12',
        '12	    __BKPT(0);',
      ];
    default:
      return [];
  }
}

function backtrace(p: Ponto): string[] {
  switch (p) {
    case 'inicio':
      return ['#0  main () at src/main.c:18'];
    case 'break-1':
    case 'break-2':
      return [
        `#0  canal_enviar (b=${p === 'break-1' ? 1 : 2}) at src/main.c:14`,
        `#1  0x08000270 in main () at src/main.c:${p === 'break-1' ? 19 : 21}`,
      ];
    case 'watch':
      return [
        '#0  strcpy () at libc/string/strcpy.c',
        '#1  0x08000238 in canal_renomear (novo=0x080003a0 "TEMP_EXTERNA") at src/main.c:10',
        '#2  0x08000268 in main () at src/main.c:20',
      ];
    case 'hardfault':
      return [
        '#0  HardFault_Handler () at src/falhas.c:12',
        '#1  <signal handler called>',
        `#2  ${hex8(PC_NA_FALHA)} in canal_enviar (b=2) at src/main.c:14`,
        '#3  0x08000270 in main () at src/main.c:21',
      ];
  }
}

function printCanal(p: Ponto): string {
  const b = bytesDoCanal(p);
  const nome = b
    .slice(0, 8)
    .map((c) => (c === 0 ? '\\000' : String.fromCharCode(c)))
    .join('');
  const ptr = ponteiroSaida(p);
  const alvo = ptr === END_BUFFER_TX ? ' <buffer_tx>' : '';
  return `$1 = {nome = "${nome}", saida = ${hex8(ptr)}${alvo}}`;
}

function examinar(p: Ponto): string[] {
  const b = bytesDoCanal(p);
  const linha = (base: number, bs: number[]) =>
    `${hex8(base)} <canal${base === END_CANAL ? '' : `+${base - END_CANAL}`}>:\t${bs.map(hex2).join('\t')}`;
  return [linha(END_CANAL, b.slice(0, 8)), linha(END_CANAL + 8, b.slice(8))];
}

function registradoresDaFalha(): string[] {
  return [
    'Quadro empilhado pelo processador ao entrar na falha:',
    `  r0   0x00000002   (b)`,
    `  r1   ${hex8(PONTEIRO_CORROMPIDO)}   (o valor de canal.saida)`,
    `  r2   0x00000000`,
    `  r3   0x20000000   (&canal)`,
    `  r12  0x00000000`,
    `  lr   0x08000271   (volta para main)`,
    `  pc   ${hex8(PC_NA_FALHA)}   (canal_enviar+6: strb r0, [r1])`,
    `  xpsr 0x01000000`,
    '',
    `CFSR = ${hex8(CFSR_NA_FALHA)}`,
    ...decodificarCfsr(CFSR_NA_FALHA).map((b) => `  ${b.nome}: ${b.significado}`),
    `HFSR = ${hex8(HFSR_NA_FALHA)}`,
    '  FORCED: uma falha de barramento virou HardFault (o BusFault não estava habilitado)',
    `BFAR = ${hex8(PONTEIRO_CORROMPIDO)}   (${regiao(PONTEIRO_CORROMPIDO)})`,
  ];
}

export interface Resposta {
  estado: Estado;
  linhas: string[];
}

/** Runs one debugger command. */
export function executar(e: Estado, c: Comando): Resposta {
  switch (c) {
    case 'break':
      if (e.breakpoint)
        return { estado: { ...e, breakpoint: false }, linhas: ['Breakpoint 1 apagado.'] };
      return {
        estado: { ...e, breakpoint: true },
        linhas: [`Breakpoint 1 at 0x08000244: file src/main.c, line 14.`],
      };
    case 'watch':
      if (e.watchpoint)
        return { estado: { ...e, watchpoint: false }, linhas: ['Watchpoint 2 apagado.'] };
      return {
        estado: { ...e, watchpoint: true },
        linhas: ['Hardware watchpoint 2: canal.saida'],
      };
    case 'continue': {
      if (e.ponto === 'hardfault')
        return {
          estado: e,
          linhas: [
            'Continuing.',
            'O programa está parado dentro do HardFault_Handler: continuar não sai dali. Use monitor reset halt.',
          ],
        };
      const p = proximo(e);
      return { estado: { ...e, ponto: p }, linhas: ['Continuing.', ...parada(p)] };
    }
    case 'bt':
      return { estado: e, linhas: backtrace(e.ponto) };
    case 'print':
      return { estado: e, linhas: [printCanal(e.ponto)] };
    case 'x':
      return { estado: e, linhas: examinar(e.ponto) };
    case 'falha':
      if (e.ponto !== 'hardfault')
        return {
          estado: e,
          linhas: [
            `pc   ${hex8(e.ponto === 'watch' ? 0x08000338 : e.ponto === 'inicio' ? 0x08000260 : 0x08000244)}`,
            'CFSR = 0x00000000   (nenhuma falha registrada até agora)',
          ],
        };
      return { estado: e, linhas: registradoresDaFalha() };
    case 'reset':
      return {
        estado: { ...e, ponto: 'inicio' },
        linhas: [
          'Resetting target',
          'Temporary breakpoint at main () at src/main.c:18',
          '18	    canal_renomear("SENSOR");',
        ],
      };
  }
}
