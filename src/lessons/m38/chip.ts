/**
 * The study board used across module 38: a generic Cortex-M4 with 512 KB of
 * flash and 128 KB of SRAM. Peripheral addresses follow the layout of the
 * most common Cortex-M4 parts, so what the student learns transfers.
 */

export interface MapRegion {
  id: string;
  name: string;
  start: number;
  end: number;
  what: string;
}

/** The architectural memory map, the same on every Cortex-M. */
export const REGIONS: readonly MapRegion[] = [
  {
    id: 'code',
    name: 'Código',
    start: 0x0000_0000,
    end: 0x1fff_ffff,
    what: 'Flash com o programa e as constantes. A tabela de vetores fica no começo.',
  },
  {
    id: 'sram',
    name: 'SRAM',
    start: 0x2000_0000,
    end: 0x3fff_ffff,
    what: 'RAM interna: variáveis, heap e pilha.',
  },
  {
    id: 'perif',
    name: 'Periféricos',
    start: 0x4000_0000,
    end: 0x5fff_ffff,
    what: 'Registradores dos periféricos do fabricante: GPIO, timers, serial, conversor AD.',
  },
  {
    id: 'ram-ext',
    name: 'RAM externa',
    start: 0x6000_0000,
    end: 0x9fff_ffff,
    what: 'Memória ligada por fora, quando o chip tem controlador para isso.',
  },
  {
    id: 'disp-ext',
    name: 'Dispositivos externos',
    start: 0xa000_0000,
    end: 0xdfff_ffff,
    what: 'Periféricos externos mapeados em memória.',
  },
  {
    id: 'ppb',
    name: 'Periféricos do núcleo',
    start: 0xe000_0000,
    end: 0xe00f_ffff,
    what: 'Iguais em todo Cortex-M: NVIC, SysTick, SCB e depuração.',
  },
  {
    id: 'vendor',
    name: 'Reservado ao fabricante',
    start: 0xe010_0000,
    end: 0xffff_ffff,
    what: 'Uso livre do fabricante; quase sempre vazio.',
  },
];

export interface ChipBlock {
  id: string;
  name: string;
  base: number;
  size: number;
  what: string;
}

export const FLASH_BASE = 0x0800_0000;
export const FLASH_SIZE = 512 * 1024;
export const SRAM_BASE = 0x2000_0000;
export const SRAM_SIZE = 128 * 1024;

/** What actually exists on the study board. Everything else is a hole. */
export const BLOCKS: readonly ChipBlock[] = [
  {
    id: 'alias',
    name: 'Espelho da flash (boot)',
    base: 0,
    size: FLASH_SIZE,
    what: 'A flash aparece também no endereço 0, onde o núcleo procura a tabela de vetores.',
  },
  { id: 'flash', name: 'Flash', base: FLASH_BASE, size: FLASH_SIZE, what: '512 KB de programa.' },
  { id: 'sram', name: 'SRAM', base: SRAM_BASE, size: SRAM_SIZE, what: '128 KB de RAM.' },
  { id: 'tim2', name: 'TIM2', base: 0x4000_0000, size: 0x400, what: 'Timer de 32 bits.' },
  { id: 'usart2', name: 'USART2', base: 0x4000_4400, size: 0x400, what: 'Serial.' },
  {
    id: 'adc1',
    name: 'ADC1',
    base: 0x4001_2000,
    size: 0x100,
    what: 'Conversor analógico-digital.',
  },
  { id: 'gpioa', name: 'GPIOA', base: 0x4002_0000, size: 0x400, what: 'Pinos PA0 a PA15.' },
  { id: 'gpiob', name: 'GPIOB', base: 0x4002_0400, size: 0x400, what: 'Pinos PB0 a PB15.' },
  { id: 'gpioc', name: 'GPIOC', base: 0x4002_0800, size: 0x400, what: 'Pinos PC0 a PC15.' },
  {
    id: 'rcc',
    name: 'RCC',
    base: 0x4002_3800,
    size: 0x400,
    what: 'Clock e reset: liga o clock de cada periférico.',
  },
  { id: 'dma2', name: 'DMA2', base: 0x4002_6400, size: 0x400, what: 'Controlador de DMA.' },
  {
    id: 'systick',
    name: 'SysTick',
    base: 0xe000_e010,
    size: 0x10,
    what: 'Timer de 24 bits do núcleo.',
  },
  {
    id: 'nvic',
    name: 'NVIC',
    base: 0xe000_e100,
    size: 0xb00,
    what: 'Controlador de interrupções.',
  },
  {
    id: 'scb',
    name: 'SCB',
    base: 0xe000_ed00,
    size: 0x90,
    what: 'Controle do sistema: reset, falhas, tabela de vetores.',
  },
];

export interface Located {
  address: number;
  region: MapRegion;
  block?: ChipBlock;
  offset?: number;
  /** Reading this address on the study board raises a fault. */
  faults: boolean;
}

export function locate(address: number): Located {
  const a = address >>> 0;
  const region = REGIONS.find((r) => a >= r.start && a <= r.end)!;
  const block = BLOCKS.find((b) => a >= b.base && a < b.base + b.size);
  return {
    address: a,
    region,
    block,
    offset: block ? a - block.base : undefined,
    faults: !block,
  };
}

/** Accepts 0x2000_0000, 20000000, 0X40020014 and plain decimal with a leading #. */
export function parseAddress(text: string): number | null {
  const t = text.trim().replace(/[_\s.]/g, '');
  if (/^(0x)?[0-9a-f]{1,8}$/i.test(t)) return parseInt(t.replace(/^0x/i, ''), 16) >>> 0;
  return null;
}
