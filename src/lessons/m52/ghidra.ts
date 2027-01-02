/**
 * Lesson 52.5: loading the course firmware (a raw .bin without symbols) in
 * Ghidra. The image starts with the Cortex-M vector table; choosing the load
 * address decides whether its pointers land inside the image. Then a
 * decompiled function full of peripheral addresses to identify with the
 * STM32F401 memory map. Addresses and bit values follow the reference manual
 * of the STM32F401 (RM0368). Pure, tested in m52.test.ts.
 */

/** Size of the firmware image (bytes). */
export const TAMANHO_IMAGEM = 0x3a40;

/** First 16 words of the image: the vector table of a Cortex-M4. */
export const VETORES: { nome: string; valor: number }[] = [
  { nome: 'Pilha inicial (MSP)', valor: 0x20010000 },
  { nome: 'Reset', valor: 0x080001ed },
  { nome: 'NMI', valor: 0x0800023d },
  { nome: 'HardFault', valor: 0x0800023d },
  { nome: 'MemManage', valor: 0x0800023d },
  { nome: 'BusFault', valor: 0x0800023d },
  { nome: 'UsageFault', valor: 0x0800023d },
  { nome: 'Reservado', valor: 0 },
  { nome: 'Reservado', valor: 0 },
  { nome: 'Reservado', valor: 0 },
  { nome: 'Reservado', valor: 0 },
  { nome: 'SVCall', valor: 0x0800023d },
  { nome: 'DebugMonitor', valor: 0x0800023d },
  { nome: 'Reservado', valor: 0 },
  { nome: 'PendSV', valor: 0x0800023d },
  { nome: 'SysTick', valor: 0x080004b1 },
];

/** USART1 is IRQ 37 on the STM32F4: entry 16 + 37 = 53, offset 0xD4. */
export const VETOR_USART1 = { indice: 53, offset: 0xd4, valor: 0x08000481 };

export const BASES = [0x00000000, 0x08000000, 0x20000000];

export interface Carga {
  base: number;
  /** Handler vectors (non-zero, excluding the stack) that fall inside the image. */
  dentro: number;
  total: number;
  /** The initial stack pointer falls in RAM (0x2000_0000 to 0x2001_0000). */
  pilhaNaRam: boolean;
}

/** How the vector table reads when the image is loaded at `base`. */
export function carregar(base: number): Carga {
  const handlers = [...VETORES.slice(1), VETOR_USART1].filter((v) => v.valor !== 0);
  const dentro = handlers.filter((v) => {
    const a = v.valor & ~1;
    return a >= base && a < base + TAMANHO_IMAGEM;
  }).length;
  const sp = VETORES[0]!.valor;
  return {
    base,
    dentro,
    total: handlers.length,
    pilhaNaRam: sp > 0x20000000 && sp <= 0x20010000,
  };
}

/** A Thumb function pointer has bit 0 set; the code starts one byte before. */
export const enderecoDoCodigo = (ponteiro: number) => ponteiro & ~1;

export interface Periferico {
  nome: string;
  base: number;
  /** Register offsets used in the lesson. */
  registradores: Record<number, string>;
}

/** Part of the STM32F401 memory map (RM0368, section 2.3 and register maps). */
export const PERIFERICOS: Periferico[] = [
  {
    nome: 'GPIOA',
    base: 0x40020000,
    registradores: { 0x00: 'MODER', 0x14: 'ODR', 0x20: 'AFRL', 0x24: 'AFRH' },
  },
  { nome: 'RCC', base: 0x40023800, registradores: { 0x30: 'AHB1ENR', 0x44: 'APB2ENR' } },
  {
    nome: 'USART1',
    base: 0x40011000,
    registradores: { 0x00: 'SR', 0x04: 'DR', 0x08: 'BRR', 0x0c: 'CR1' },
  },
  { nome: 'SPI1', base: 0x40013000, registradores: { 0x00: 'CR1', 0x0c: 'DR' } },
  { nome: 'USART2', base: 0x40004400, registradores: { 0x04: 'DR', 0x08: 'BRR' } },
];

/** Name of the register at an absolute address, like "USART1->BRR". */
export function registrador(addr: number): string | undefined {
  for (const p of PERIFERICOS) {
    const off = addr - p.base;
    if (off >= 0 && off < 0x400) {
      const r = p.registradores[off];
      return r ? `${p.nome}->${r}` : `${p.nome} + 0x${off.toString(16)}`;
    }
  }
  return undefined;
}

export interface Constante {
  endereco: number;
  /** Options shown to the student; the first is right (the widget shuffles). */
  opcoes: string[];
  explicacao: string;
}

/** The function as Ghidra's decompiler shows it, without symbols. */
export const FUN_UART = `void FUN_08000240(void)
{
  *(uint *)0x40023830 = *(uint *)0x40023830 | 1;
  *(uint *)0x40023844 = *(uint *)0x40023844 | 0x10;
  *(uint *)0x40020000 = (*(uint *)0x40020000 & 0xffc3ffff) | 0x280000;
  *(uint *)0x40020024 = (*(uint *)0x40020024 & 0xfffff00f) | 0x770;
  *(uint *)0x40011008 = 0x8b;
  *(uint *)0x4001100c = 0x202c;
  return;
}`;

/** The same function after naming the registers and the function. */
export const FUN_UART_NOMEADA = `void uart1_init(void)
{
  RCC->AHB1ENR |= 1;              /* clock do GPIOA */
  RCC->APB2ENR |= 0x10;           /* clock da USART1 (bit 4) */
  GPIOA->MODER = (GPIOA->MODER & 0xffc3ffff) | 0x280000;  /* PA9 e PA10: função alternativa */
  GPIOA->AFRH  = (GPIOA->AFRH & 0xfffff00f) | 0x770;      /* AF7 = USART1 */
  USART1->BRR = 0x8b;             /* 16 MHz / 139 = 115.108 bit/s */
  USART1->CR1 = 0x202c;           /* UE, RXNEIE, TE e RE */
}`;

export const CONSTANTES: Constante[] = [
  {
    endereco: 0x40023830,
    opcoes: ['RCC->AHB1ENR', 'GPIOA->ODR', 'USART1->CR1'],
    explicacao:
      'RCC começa em 0x4002_3800; o deslocamento 0x30 é o AHB1ENR, que liga o clock das portas GPIO. O bit 0 é o GPIOA.',
  },
  {
    endereco: 0x40023844,
    opcoes: ['RCC->APB2ENR', 'RCC->AHB1ENR', 'SPI1->CR1'],
    explicacao: 'RCC + 0x44 é o APB2ENR. O bit 4 (0x10) liga o clock da USART1.',
  },
  {
    endereco: 0x40020024,
    opcoes: ['GPIOA->AFRH', 'GPIOA->MODER', 'USART1->BRR'],
    explicacao:
      'GPIOA + 0x24 escolhe a função alternativa dos pinos 8 a 15. 0x770 põe AF7 (USART1) nos pinos 9 e 10.',
  },
  {
    endereco: 0x40011008,
    opcoes: ['USART1->BRR', 'USART2->BRR', 'USART1->DR'],
    explicacao:
      'USART1 começa em 0x4001_1000; + 0x08 é o BRR, o divisor do baud rate. A USART2 fica em 0x4000_4400.',
  },
];

/** Baud rate from BRR with 16x oversampling: f / BRR. */
export const baudDoBrr = (fClock: number, brr: number) => fClock / brr;

export const NOMES_FUNCAO = [
  {
    nome: 'uart1_init',
    certo: true,
    porque:
      'Liga clocks, põe PA9 e PA10 na USART1, ajusta o baud e habilita TX, RX e a interrupção.',
  },
  {
    nome: 'led_piscar',
    porque:
      'Não há escrita no ODR nem espera: a função só configura, e o periférico principal é a USART1.',
  },
  { nome: 'spi_flash_ler', porque: 'Nenhum endereço do SPI1 (0x4001_3000) aparece.' },
];
