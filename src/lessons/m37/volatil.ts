/**
 * Lesson 37.6: a flag set by an interrupt and a main loop waiting for it.
 * Whether the loop ever sees the flag depends on `volatile` and on the
 * optimization level. The assembly is what GCC for Cortex-M produces, trimmed.
 */

export type Opt = 'O0' | 'O2';

export const SOURCE = (vol: boolean) => `${vol ? 'volatile ' : ''}bool pronto = false;

void USART1_IRQHandler(void) {   /* chegou um byte */
    byte_recebido = USART1->DR;
    pronto = true;
}

int main(void) {
    iniciar_serial();
    while (!pronto) {
        /* espera */
    }
    processar(byte_recebido);
}`;

const ASM: Record<string, string> = {
  'false-O0': `.L3:    ldr     r3, =pronto
        ldrb    r3, [r3]      @ lê pronto da RAM
        eor     r3, r3, #1
        cmp     r3, #0
        bne     .L3           @ volta e lê de novo`,
  'false-O2': `        ldr     r3, =pronto
        ldrb    r3, [r3]      @ lê pronto UMA vez
        cbnz    r3, .L_sai
.L_trava:
        b       .L_trava      @ laço vazio: nunca mais olha a RAM
.L_sai: ...`,
  'true-O0': `.L3:    ldr     r3, =pronto
        ldrb    r3, [r3]      @ lê pronto da RAM
        eor     r3, r3, #1
        cmp     r3, #0
        bne     .L3`,
  'true-O2': `        ldr     r2, =pronto
.L2:    ldrb    r3, [r2]      @ lê a RAM a cada volta
        cmp     r3, #0
        beq     .L2`,
};

export function assembly(vol: boolean, opt: Opt): string {
  return ASM[`${vol}-${opt}`]!;
}

/** Does the loop leave after the interrupt sets the flag? */
export function loopExits(vol: boolean, opt: Opt): boolean {
  return vol || opt === 'O0';
}

export function explain(vol: boolean, opt: Opt): string {
  if (vol)
    return 'Com volatile, o compilador lê a variável da memória a cada volta, com qualquer otimização. A interrupção muda a RAM e o laço vê.';
  if (opt === 'O0')
    return 'Sem otimização, o compilador lê a RAM a cada volta por acaso, não por garantia. Funciona no teste de bancada e quebra no build de produção.';
  return 'Com -O2, o compilador vê que nada dentro do laço muda pronto e lê a variável uma vez só. A interrupção muda a RAM, mas o laço nunca mais olha: trava para sempre.';
}
