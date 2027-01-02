/**
 * Lesson 51.7: a stack buffer overflow in the NOME command of the lock's
 * serial parser. `char nome[8]` sits below the saved return address (and
 * below a canary when -fstack-protector is on). The input is copied with
 * strcpy (vulnerable) or checked first (fixed). Pure, tested.
 */
import type { Cell } from '../embarcados/memoria';

export const BASE = 0x2001ffd0;
export const RETORNO = 0x08001235; // Thumb address in the flash
export const CANARIO = 0x5a3c96e1;
export const FLASH = [0x08000000, 0x08100000] as const;
export const RAM = [0x20000000, 0x20020000] as const;

export interface Opcoes {
  corrigido: boolean;
  canario: boolean;
  /** MPU marks the RAM as never-execute (XN). */
  mpu: boolean;
}

export type Desfecho = 'ok' | 'recusado' | 'canario' | 'desvio' | 'hardfault' | 'executou' | 'mpu';

export interface Quadro {
  cells: Cell[];
  /** Addresses written past `nome`. */
  corrompidos: number[];
  retorno: number;
  desfecho: Desfecho;
  texto: string;
}

const le32 = (v: number) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
const fromLe = (b: readonly number[]) =>
  (b[0]! | (b[1]! << 8) | (b[2]! << 16) | (b[3]! << 24)) >>> 0;

/** Bytes a string becomes in the serial line (Latin-1 is enough here). */
export function entradaBytes(s: string): number[] {
  return Array.from(s, (c) => c.charCodeAt(0) & 0xff);
}

/**
 * The attacker's line: 8 bytes that stand for machine code, then the address
 * of the buffer itself (with the Thumb bit). No zero byte, so strcpy copies
 * everything. Aimed at the layout without a canary.
 */
export const ATAQUE: readonly number[] = [
  0xc0,
  0xde,
  0xc0,
  0xde,
  0xc0,
  0xde,
  0xc0,
  0xde,
  ...le32(BASE + 1),
];

export function executar(entrada: readonly number[], o: Opcoes): Quadro {
  const layout: { owner: string; len: number; init: number[] }[] = [
    { owner: 'nome', len: 8, init: Array(8).fill(null) },
    ...(o.canario ? [{ owner: 'canário', len: 4, init: le32(CANARIO) }] : []),
    { owner: 'retorno', len: 4, init: le32(RETORNO) },
    { owner: 'chamador', len: 4, init: [0x00, 0x00, 0x00, 0x00] },
  ];
  const cells: Cell[] = [];
  let addr = BASE;
  for (const v of layout)
    for (let k = 0; k < v.len; k++)
      cells.push({ address: addr++, value: v.init[k] ?? null, owner: v.owner, part: k });

  const zeroAt = entrada.indexOf(0);
  const copia = [...(zeroAt >= 0 ? entrada.slice(0, zeroAt) : entrada), 0];

  if (o.corrigido && copia.length > 8) {
    return {
      cells,
      corrompidos: [],
      retorno: RETORNO,
      desfecho: 'recusado',
      texto: `O código confere o tamanho antes de copiar: ${copia.length - 1} caracteres não cabem em 7. Responde "ERRO nome longo" e nada é escrito.`,
    };
  }

  const corrompidos: number[] = [];
  copia.forEach((b, i) => {
    const c = cells[i];
    if (!c) return;
    if (i >= 8 && c.value !== b) corrompidos.push(c.address);
    c.value = b;
  });

  const bytesDe = (owner: string) =>
    cells.filter((c) => c.owner === owner).map((c) => c.value ?? 0);
  const retorno = fromLe(bytesDe('retorno'));
  const texto = (d: Desfecho) => {
    switch (d) {
      case 'ok':
        return `Coube: ${copia.length} bytes contando o zero final. A função volta para quem chamou.`;
      case 'canario':
        return 'Antes de voltar, o código que o compilador acrescentou confere o canário. Ele mudou: __stack_chk_fail() registra a falha e reinicia o aparelho, sem usar o endereço corrompido.';
      case 'desvio':
        return `O endereço de retorno virou 0x${hex8(retorno)}, outro ponto da flash. O programa continua no lugar errado: trava, faz algo sem sentido ou cai em falha.`;
      case 'hardfault':
        return `O endereço de retorno virou 0x${hex8(retorno)}, que não é memória de programa. O processador cai em HardFault e o aparelho reinicia.`;
      case 'executou':
        return `O endereço de retorno virou 0x${hex8(retorno)}: o próprio buffer, na RAM. O processador executa os bytes que o atacante mandou. Ele controla o aparelho.`;
      case 'mpu':
        return `O endereço de retorno aponta para a RAM (0x${hex8(retorno)}), mas a MPU marcou a RAM como não executável. O processador cai em MemManage e o aparelho reinicia em vez de rodar o código do atacante.`;
      default:
        return '';
    }
  };
  let desfecho: Desfecho;
  if (corrompidos.length === 0) desfecho = 'ok';
  else if (o.canario && fromLe(bytesDe('canário')) !== CANARIO) desfecho = 'canario';
  else if (retorno === RETORNO) desfecho = 'ok';
  else if (retorno >= RAM[0] && retorno < RAM[1]) desfecho = o.mpu ? 'mpu' : 'executou';
  else if (retorno >= FLASH[0] && retorno < FLASH[1]) desfecho = 'desvio';
  else desfecho = 'hardfault';
  return { cells, corrompidos, retorno, desfecho, texto: texto(desfecho) };
}

const hex8 = (v: number) => v.toString(16).toUpperCase().padStart(8, '0');

export const VULNERAVEL_C = `static void cmd_nome(const char *arg) {
    char nome[8];
    strcpy(nome, arg);              /* copia até achar o zero */
    salvar_nome(nome);
}`;

export const CORRIGIDO_C = `static void cmd_nome(const char *arg) {
    char nome[8];
    size_t n = strnlen(arg, sizeof(nome));
    if (n >= sizeof(nome)) {        /* 7 letras e o zero */
        saida("ERRO nome longo\\n");
        return;
    }
    memcpy(nome, arg, n + 1u);      /* cabe: copia com o zero */
    salvar_nome(nome);
}`;
