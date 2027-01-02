/**
 * Lesson 46.3: C functions and the assembly GCC typically generates for a
 * Cortex-M4 (arm-none-eabi-gcc, -mcpu=cortex-m4 -mthumb). Each assembly line
 * points at the C line it came from, so the widget can light both.
 */

export interface AsmLine {
  text: string;
  /** C line (1-based) this instruction comes from; 0 for labels and glue. */
  c: number;
}

export interface Variant {
  id: string;
  name: string;
  asm: AsmLine[];
  note: string;
}

export interface CExample {
  id: string;
  name: string;
  c: string;
  variants: Variant[];
}

const L = (c: number, text: string): AsmLine => ({ c, text });

export const C_EXAMPLES: readonly CExample[] = [
  {
    id: 'soma',
    name: 'Somar um vetor',
    c: `int32_t soma(const int32_t *v, uint32_t n) {
    int32_t s = 0;
    for (uint32_t i = 0; i < n; i++)
        s += v[i];
    return s;
}`,
    variants: [
      {
        id: 'O0',
        name: '-O0',
        note: 'Sem otimização, cada variável mora na pilha: é lida antes de cada uso e escrita depois. Fácil de depurar, lento: 11 instruções por volta do laço.',
        asm: [
          L(0, 'soma:'),
          L(1, '    push    {r7}'),
          L(1, '    sub     sp, sp, #20'),
          L(1, '    add     r7, sp, #0'),
          L(1, '    str     r0, [r7, #4]      @ v'),
          L(1, '    str     r1, [r7]          @ n'),
          L(2, '    movs    r3, #0'),
          L(2, '    str     r3, [r7, #12]     @ s = 0'),
          L(3, '    movs    r3, #0'),
          L(3, '    str     r3, [r7, #8]      @ i = 0'),
          L(3, '    b       .L2'),
          L(0, '.L3:'),
          L(4, '    ldr     r3, [r7, #8]      @ i'),
          L(4, '    lsls    r3, r3, #2        @ i * 4'),
          L(4, '    ldr     r2, [r7, #4]      @ v'),
          L(4, '    add     r3, r3, r2        @ &v[i]'),
          L(4, '    ldr     r3, [r3]          @ v[i]'),
          L(4, '    ldr     r2, [r7, #12]     @ s'),
          L(4, '    add     r3, r3, r2'),
          L(4, '    str     r3, [r7, #12]     @ s += v[i]'),
          L(3, '    ldr     r3, [r7, #8]'),
          L(3, '    adds    r3, r3, #1'),
          L(3, '    str     r3, [r7, #8]      @ i++'),
          L(0, '.L2:'),
          L(3, '    ldr     r2, [r7, #8]'),
          L(3, '    ldr     r3, [r7]'),
          L(3, '    cmp     r2, r3'),
          L(3, '    bcc     .L3               @ i < n, sem sinal'),
          L(5, '    ldr     r3, [r7, #12]'),
          L(5, '    mov     r0, r3'),
          L(6, '    adds    r7, r7, #20'),
          L(6, '    mov     sp, r7'),
          L(6, '    pop     {r7}'),
          L(6, '    bx      lr'),
        ],
      },
      {
        id: 'O2',
        name: '-O2',
        note: 'Tudo em registradores. O índice virou um ponteiro que anda de 4 em 4, e o laço tem 4 instruções. O caso n = 0 foi separado no começo.',
        asm: [
          L(0, 'soma:'),
          L(3, '    cbz     r1, .L4           @ n == 0?'),
          L(3, '    add     r1, r0, r1, lsl #2 @ fim = v + n'),
          L(2, '    movs    r3, #0            @ s = 0'),
          L(0, '.L3:'),
          L(4, '    ldr     r2, [r0], #4      @ v[i], e avança'),
          L(3, '    cmp     r0, r1'),
          L(4, '    add     r3, r3, r2        @ s += v[i]'),
          L(3, '    bne     .L3'),
          L(5, '    mov     r0, r3'),
          L(6, '    bx      lr'),
          L(0, '.L4:'),
          L(5, '    mov     r0, r1            @ retorna 0'),
          L(6, '    bx      lr'),
        ],
      },
    ],
  },
  {
    id: 'volatile',
    name: 'Esperar um bit de um registrador',
    c: `#define UART_SR (*(volatile uint32_t *)0x40011000)

void espera_tx(void) {
    while ((UART_SR & (1u << 7)) == 0) {
    }
}`,
    variants: [
      {
        id: 'com',
        name: 'Com volatile, -O2',
        note: 'O registrador é lido a cada volta. Para testar o bit 7, o compilador desloca 24 casas: o bit 7 vira o bit de sinal, e bpl desvia se ele for zero.',
        asm: [
          L(0, 'espera_tx:'),
          L(4, '    ldr     r2, .L5           @ 0x40011000'),
          L(0, '.L2:'),
          L(4, '    ldr     r3, [r2]          @ lê UART_SR'),
          L(4, '    lsls    r3, r3, #24       @ bit 7 vai para o sinal'),
          L(4, '    bpl     .L2               @ ainda zero: de novo'),
          L(6, '    bx      lr'),
          L(0, '.L5:'),
          L(0, '    .word   0x40011000'),
        ],
      },
      {
        id: 'sem',
        name: 'Sem volatile, -O2',
        note: 'Sem volatile, o compilador pode supor que o valor não muda sozinho. Ele lê uma vez e, se o bit estiver em zero, entra num laço eterno que nunca mais lê o registrador.',
        asm: [
          L(0, 'espera_tx:'),
          L(4, '    ldr     r3, .L5'),
          L(4, '    ldr     r3, [r3]          @ lê uma vez só'),
          L(4, '    lsls    r3, r3, #24'),
          L(4, '    bmi     .L1               @ bit ligado: sai'),
          L(0, '.L2:'),
          L(4, '    b       .L2               @ laço eterno'),
          L(0, '.L1:'),
          L(6, '    bx      lr'),
          L(0, '.L5:'),
          L(0, '    .word   0x40011000'),
        ],
      },
    ],
  },
  {
    id: 'divisao',
    name: 'Dividir por uma constante',
    c: `uint32_t dezenas(uint32_t x) {
    return x / 10;
}

int32_t media(int32_t a, int32_t b) {
    return (a + b) / 2;
}`,
    variants: [
      {
        id: 'O2',
        name: '-O2',
        note: 'Dividir por 10 virou multiplicar por 0xCCCCCCCD e deslocar: mais rápido que a instrução de divisão. E dividir por 2 com sinal não é só um deslocamento: o compilador soma o bit de sinal antes, para arredondar para zero como o C manda.',
        asm: [
          L(0, 'dezenas:'),
          L(2, '    ldr     r3, .L3           @ 0xCCCCCCCD'),
          L(2, '    umull   r3, r0, r3, r0    @ 64 bits: x * 0xCCCCCCCD'),
          L(2, '    lsrs    r0, r0, #3        @ parte alta >> 3'),
          L(3, '    bx      lr'),
          L(0, 'media:'),
          L(6, '    add     r0, r0, r1        @ a + b'),
          L(6, '    add     r0, r0, r0, lsr #31 @ + 1 se negativo'),
          L(6, '    asrs    r0, r0, #1        @ >> 1 com sinal'),
          L(7, '    bx      lr'),
        ],
      },
    ],
  },
];
