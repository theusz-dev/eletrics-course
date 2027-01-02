/**
 * Lesson 37.5: where each declaration of a small program ends up, and how
 * the stack grows down towards the heap in 8 KB of RAM. Sizes are what GCC
 * for Cortex-M gives; the function code size is typical.
 */
import { sectionTotals, type Declaration } from '../embarcados/memoria';

export const FLASH = 32 * 1024;
export const RAM = 8 * 1024;
/** Stack frame of one call of the recursive function (typical). */
export const FRAME = 64;

export const DECLS: Declaration[] = [
  {
    id: 'codigo',
    code: 'int main(void) { ... }  /* e as outras funções */',
    section: '.text',
    flash: 2400,
    ram: 0,
    why: 'Código é só leitura: fica na flash e o processador executa direto de lá.',
  },
  {
    id: 'versao',
    code: 'const char versao[] = "v1.4.2";',
    section: '.rodata',
    flash: 7,
    ram: 0,
    why: 'const global fica na flash. São 6 letras e o zero que termina a string.',
  },
  {
    id: 'seno',
    code: 'static const uint16_t seno[256] = { ... };',
    section: '.rodata',
    flash: 512,
    ram: 0,
    why: 'Tabela constante: 256 × 2 bytes na flash, sem gastar RAM.',
  },
  {
    id: 'seno-ram',
    code: 'uint16_t seno_ram[256] = { ... };',
    section: '.data',
    flash: 512,
    ram: 512,
    why: 'Sem const, a mesma tabela vai para a .data: o valor inicial fica na flash e é copiado para a RAM no boot. Ocupa as duas.',
  },
  {
    id: 'contador',
    code: 'uint32_t contador = 0;',
    section: '.bss',
    flash: 0,
    ram: 4,
    why: 'Global que começa em zero vai para a .bss: o boot zera a área, então não precisa guardar nada na flash.',
  },
  {
    id: 'limite',
    code: 'uint32_t limite = 500;',
    section: '.data',
    flash: 4,
    ram: 4,
    why: 'Global com valor inicial diferente de zero: 4 bytes na flash (o 500) e 4 na RAM (a variável).',
  },
  {
    id: 'rx',
    code: 'static uint8_t buffer_rx[1024];',
    section: '.bss',
    flash: 0,
    ram: 1024,
    why: 'Vetor global sem valor inicial começa zerado: .bss. É o tipo de coisa que enche a RAM sem ninguém perceber.',
  },
  {
    id: 'chamadas',
    code: 'void f(void) { static uint32_t chamadas; ... }',
    section: '.bss',
    flash: 0,
    ram: 4,
    why: 'static dentro da função não vai para a pilha: vive o programa todo, na .bss, e guarda o valor entre as chamadas.',
  },
  {
    id: 'malloc',
    code: 'char *msg = malloc(200);',
    section: 'heap',
    flash: 0,
    ram: 200,
    why: 'malloc pede bytes ao heap enquanto o programa roda. O ligador não sabe quanto vai ser usado.',
  },
  {
    id: 'quadro',
    code: 'void g(void) { uint8_t quadro[2048]; ... }',
    section: 'pilha',
    flash: 0,
    ram: 2048,
    why: 'Variável local, sem static: existe só enquanto g() roda, na pilha. O tamanho do build nem mostra.',
  },
];

export interface RamLayout {
  data: number;
  bss: number;
  heap: number;
  stack: number;
  free: number;
  flash: number;
  collision: boolean;
}

/** RAM from the bottom: .data, .bss, heap going up; stack from the top going down. */
export function ramLayout(selected: ReadonlySet<string>, depth: number): RamLayout {
  const decls = DECLS.filter((d) => selected.has(d.id));
  const t = sectionTotals(decls);
  const stack = t.pilha + depth * FRAME;
  const used = t['.data'] + t['.bss'] + t.heap + stack;
  return {
    data: t['.data'],
    bss: t['.bss'],
    heap: t.heap,
    stack,
    free: Math.max(0, RAM - used),
    flash: t.flash,
    collision: used > RAM,
  };
}

/** Deepest recursion that still fits with the given declarations. */
export function maxDepth(selected: ReadonlySet<string>): number {
  const l = ramLayout(selected, 0);
  return Math.floor((RAM - (l.data + l.bss + l.heap + l.stack)) / FRAME);
}
