/**
 * Assembly programs the module 46 widgets run on the simulator, with the
 * memory and symbols each one needs.
 */
import type { CpuOptions } from './cpu';

export interface Example {
  id: string;
  name: string;
  src: string;
  options?: CpuOptions;
  explain: string;
}

const arr = (base: number, words: number[]): Record<number, number> => {
  const m: Record<number, number> = {};
  words.forEach((w, i) => {
    for (let b = 0; b < 4; b++) m[base + 4 * i + b] = (w >>> (8 * b)) & 0xff;
  });
  return m;
};

export const PIPELINE_PROGRAM = `    movs r0, #0        @ soma = 0
    movs r1, #3        @ contador = 3
laco:
    adds r0, r0, r1    @ soma += contador
    subs r1, r1, #1    @ contador--
    bne laco           @ repete enquanto não zerou
    b .                @ fim`;

export const EXAMPLES: readonly Example[] = [
  {
    id: 'flags',
    name: 'Somar e olhar as flags',
    src: `    movs r0, #200
    movs r1, #100
    adds r2, r0, r1     @ 300: sem carry, sem overflow
    ldr  r3, =0x7FFFFFFF
    adds r4, r3, #1     @ passa do maior positivo: V = 1
    ldr  r5, =0xFFFFFFFF
    adds r6, r5, #1     @ passa de 32 bits: C = 1 e Z = 1
    b .`,
    explain:
      'Cada adds atualiza N, Z, C e V. Repare na diferença entre C (estouro sem sinal) e V (estouro com sinal).',
  },
  {
    id: 'maior',
    name: 'O maior de dois números',
    src: `    movs r0, #7
    movs r1, #12
    cmp  r0, r1         @ calcula r0 - r1 só para as flags
    bge  fica_r0        @ com sinal: r0 >= r1?
    mov  r2, r1
    b    fim
fica_r0:
    mov  r2, r0
fim:
    b .`,
    explain:
      'cmp não guarda resultado: só acende as flags. O desvio condicional lê as flags. bge é para números com sinal; para sem sinal, seria bhs.',
  },
  {
    id: 'soma-vetor',
    name: 'Somar um vetor na RAM',
    src: `    ldr  r0, =0x20000000 @ endereço do vetor
    movs r1, #5          @ cinco elementos
    movs r2, #0          @ soma
laco:
    ldr  r3, [r0], #4    @ lê e avança o ponteiro 4 bytes
    adds r2, r2, r3
    subs r1, r1, #1
    bne  laco
    b .`,
    options: { memory: arr(0x20000000, [3, 1, 4, 1, 5]) },
    explain:
      'ldr com pós-incremento lê a palavra e soma 4 ao ponteiro na mesma instrução. subs acende Z quando o contador zera, e bne para de desviar.',
  },
  {
    id: 'bits',
    name: 'Ligar, desligar e testar bits',
    src: `    ldr  r0, =0x20000000 @ um "registrador" de periférico na RAM
    ldr  r1, [r0]
    movs r2, #1
    lsls r2, r2, #5      @ máscara do bit 5
    orrs r1, r1, r2      @ liga o bit 5
    movs r2, #3
    bics r1, r1, r2      @ desliga os bits 0 e 1
    str  r1, [r0]
    tst  r1, #0x20       @ o bit 5 está ligado?
    bne  ligado
    movs r3, #0
    b .
ligado:
    movs r3, #1
    b .`,
    options: { memory: arr(0x20000000, [0x0f]) },
    explain:
      'É o ler, alterar e escrever do módulo 37, em assembly: ldr, orr e bic, str. tst faz um and só para as flags.',
  },
];

export const STACK_PROGRAM = `main:
    push {r4, lr}         @ guarda r4 e o retorno de main
    movs r0, #5
    bl   quadrado_mais_um
    mov  r4, r0           @ resultado: 26
    pop  {r4, pc}         @ restaura r4 e volta
quadrado_mais_um:
    push {r4, lr}         @ prólogo: salva o que vai usar
    sub  sp, sp, #8       @ espaço para uma variável local
    str  r0, [sp, #4]     @ guarda o argumento na pilha
    bl   quadrado
    adds r0, r0, #1
    add  sp, sp, #8       @ epílogo: libera a variável local
    pop  {r4, pc}         @ volta direto, tirando o LR da pilha para o PC
quadrado:
    muls r0, r0, r0       @ função folha: não usa a pilha
    bx   lr`;

export const STACK_OPTIONS: CpuOptions = { regs: { 4: 0xaaaa } };

/** The startup code of lesson 46.8, with the symbols the linker script would give. */
export const STARTUP_PROGRAM = `Reset_Handler:
    ldr  r0, =_sidata     @ origem: valores iniciais na flash
    ldr  r1, =_sdata      @ destino: .data na RAM
    ldr  r2, =_edata
copia:
    cmp  r1, r2
    bhs  zera_bss         @ terminou a .data?
    ldr  r3, [r0], #4
    str  r3, [r1], #4
    b    copia
zera_bss:
    ldr  r1, =_sbss
    ldr  r2, =_ebss
    movs r3, #0
zera:
    cmp  r1, r2
    bhs  chama_main
    str  r3, [r1], #4
    b    zera
chama_main:
    bl   main
    b    .                @ se main voltar, fica aqui
main:
    bx   lr`;

export const STARTUP_SYMBOLS = {
  _sidata: 0x08001000,
  _sdata: 0x20000000,
  _edata: 0x2000000c,
  _sbss: 0x2000000c,
  _ebss: 0x20000018,
};

export const STARTUP_OPTIONS: CpuOptions = {
  symbols: STARTUP_SYMBOLS,
  memory: {
    ...arr(0x08001000, [0x00000064, 0x12345678, 0x3f800000]),
    // garbage in RAM at power-up
    ...arr(0x20000000, [0xdeadbeef, 0x5a5a5a5a, 0x0badf00d, 0xcafebabe, 0x77777777, 0x13131313]),
  },
  entry: 'Reset_Handler',
};
