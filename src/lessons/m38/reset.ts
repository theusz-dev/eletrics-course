/**
 * Lesson 38.3: what a Cortex-M does between reset and main, one step at a
 * time, and what goes wrong when one piece of the startup is missing.
 */
import { SRAM_BASE, SRAM_SIZE } from './chip';

export type ResetFault = 'nenhum' | 'sem-thumb' | 'pilha-errada' | 'sem-copia' | 'sem-zerar';

export const FAULTS: readonly { id: ResetFault; label: string }[] = [
  { id: 'nenhum', label: 'Startup correto' },
  { id: 'sem-thumb', label: 'Endereço do Reset_Handler sem o bit 0' },
  { id: 'pilha-errada', label: 'Pilha inicial fora da RAM' },
  { id: 'sem-copia', label: 'Startup sem a cópia da .data' },
  { id: 'sem-zerar', label: 'Startup sem zerar a .bss' },
];

export const STACK_TOP = SRAM_BASE + SRAM_SIZE; // 0x2002_0000
export const RESET_HANDLER = 0x0800_0198;

export interface ResetStep {
  title: string;
  detail: string;
  /** Line of STARTUP_C to highlight, 0 when the step happens in hardware. */
  line: number;
  sp: number | null;
  pc: number | null;
  data: 'lixo' | 'copiada';
  bss: 'lixo' | 'zerada';
  status: 'ok' | 'falha';
}

export const STARTUP_C = `extern uint32_t _sidata, _sdata, _edata, _sbss, _ebss, _estack;

void Reset_Handler(void) {
    uint32_t *src = &_sidata;          /* valores iniciais na flash */
    for (uint32_t *dst = &_sdata; dst < &_edata; )
        *dst++ = *src++;               /* copia a .data para a RAM */
    for (uint32_t *dst = &_sbss; dst < &_ebss; )
        *dst++ = 0;                    /* zera a .bss */
    SystemInit();                      /* clock, FPU */
    main();
    while (1) { }                      /* main não deveria voltar */
}

__attribute__((section(".isr_vector")))
const uint32_t vetores[] = {
    (uint32_t)&_estack,                /* 0x0000_0000: pilha inicial */
    (uint32_t)Reset_Handler,           /* 0x0000_0004: reset */
    (uint32_t)NMI_Handler,
    (uint32_t)HardFault_Handler,
    /* ... */
};`;

const hex = (n: number) =>
  '0x' +
  (n >>> 0)
    .toString(16)
    .toUpperCase()
    .padStart(8, '0')
    .replace(/^(.{4})/, '$1_');

export function vectorWords(fault: ResetFault): { sp: number; reset: number } {
  return {
    sp: fault === 'pilha-errada' ? 0x2003_0000 : STACK_TOP,
    reset: fault === 'sem-thumb' ? RESET_HANDLER : RESET_HANDLER | 1,
  };
}

export function resetSteps(fault: ResetFault): ResetStep[] {
  const v = vectorWords(fault);
  const steps: ResetStep[] = [];
  const base = { data: 'lixo' as const, bss: 'lixo' as const };
  steps.push({
    ...base,
    title: 'Reset: o núcleo lê a palavra do endereço 0x0000_0000',
    detail: `É o valor inicial da pilha: SP = ${hex(v.sp)}. Nenhuma instrução rodou ainda; é o hardware que faz isso.`,
    line: 16,
    sp: v.sp,
    pc: null,
    status: 'ok',
  });
  steps.push({
    ...base,
    title: 'O núcleo lê a palavra do endereço 0x0000_0004',
    detail: `É o endereço do Reset_Handler: ${hex(v.reset)}. O bit 0 em 1 diz "código Thumb", o único que o Cortex-M executa; o PC recebe ${hex(v.reset & ~1)}.`,
    line: 17,
    sp: v.sp,
    pc: v.reset & ~1,
    status: 'ok',
  });
  if (fault === 'sem-thumb') {
    steps.push({
      ...base,
      title: 'Falha na primeira instrução',
      detail:
        'O bit 0 do vetor veio em 0, o que pediria o modo ARM, que o Cortex-M não tem. O núcleo levanta uma UsageFault (INVSTATE), que vira HardFault. O código nunca rodou uma linha. Quem causa isso quase sempre é uma tabela de vetores montada à mão ou um linker script errado.',
      line: 17,
      sp: v.sp,
      pc: null,
      status: 'falha',
    });
    return steps;
  }
  if (fault === 'pilha-errada') {
    steps.push({
      ...base,
      title: 'Falha no primeiro empilhamento',
      detail: `A pilha começa em ${hex(v.sp)}, mas a RAM termina em ${hex(STACK_TOP - 1)}. A primeira função que guarda algo na pilha escreve num buraco do mapa: BusFault, que vira HardFault. E o HardFault também tenta empilhar, então o núcleo trava (lockup). Sintoma típico: a placa não responde nem ao depurador depois do reset. Causa comum: linker script de outro chip, com mais RAM.`,
      line: 3,
      sp: v.sp,
      pc: RESET_HANDLER,
      status: 'falha',
    });
    return steps;
  }
  steps.push({
    ...base,
    title: 'O Reset_Handler começa a rodar',
    detail:
      'Agora é software. A RAM ainda tem o que sobrou de antes, ou valores aleatórios depois de ligar.',
    line: 3,
    sp: v.sp,
    pc: RESET_HANDLER,
    status: 'ok',
  });
  const data = fault === 'sem-copia' ? 'lixo' : 'copiada';
  steps.push({
    data,
    bss: 'lixo',
    title:
      fault === 'sem-copia' ? 'A cópia da .data não existe' : 'Copia a .data da flash para a RAM',
    detail:
      fault === 'sem-copia'
        ? 'As globais com valor inicial (uint32_t limite = 500;) ficam com o que estava na RAM. O programa roda, mas começa com números errados.'
        : 'Os valores iniciais das globais estão gravados na flash, a partir de _sidata. O laço copia palavra por palavra até _edata. Agora limite vale 500 na RAM.',
    line: 5,
    sp: v.sp,
    pc: RESET_HANDLER + 0x0c,
    status: fault === 'sem-copia' ? 'falha' : 'ok',
  });
  const bss = fault === 'sem-zerar' ? 'lixo' : 'zerada';
  steps.push({
    data,
    bss,
    title: fault === 'sem-zerar' ? 'A .bss não foi zerada' : 'Zera a .bss',
    detail:
      fault === 'sem-zerar'
        ? 'O C garante que uma global sem valor inicial começa em zero, e é este laço que cumpre a promessa. Sem ele, um contador começa com lixo, e um ponteiro "nulo" aponta para qualquer lugar.'
        : 'As globais sem valor inicial (uint32_t contador;) ficam entre _sbss e _ebss, e o C promete que começam em 0. É este laço que cumpre a promessa.',
    line: 7,
    sp: v.sp,
    pc: RESET_HANDLER + 0x1c,
    status: fault === 'sem-zerar' ? 'falha' : 'ok',
  });
  steps.push({
    data,
    bss,
    title: 'SystemInit: clock e FPU',
    detail:
      'Configura a árvore de clock (aula 38.4) e liga a unidade de ponto flutuante. Até aqui o chip roda no oscilador interno, de 16 MHz.',
    line: 9,
    sp: v.sp,
    pc: 0x0800_0240,
    status: 'ok',
  });
  const ok = fault === 'nenhum';
  steps.push({
    data,
    bss,
    title: 'Chega ao main',
    detail: ok
      ? 'A RAM está como o C promete: globais com os valores iniciais e o resto em zero. Só agora o seu código começa.'
      : 'O main roda, e é aqui que o defeito aparece: longe da causa. Por isso vale conhecer o startup, mesmo que a IDE o gere para você.',
    line: 10,
    sp: v.sp - 8,
    pc: 0x0800_02a0,
    status: ok ? 'ok' : 'falha',
  });
  return steps;
}

export { hex as formatWord };
