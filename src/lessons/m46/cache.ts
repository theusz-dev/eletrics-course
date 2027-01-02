/**
 * Lesson 46.6: a data cache and a DMA controller that does not see it, on a
 * Cortex-M7-like core with a write-back cache. Sending (the CPU writes, the
 * DMA reads) and receiving (the DMA writes, the CPU reads), with the cache
 * maintenance that makes each one correct.
 */

export type Direction = 'envio' | 'recepcao';

export interface CacheFix {
  clean: boolean; // SCB_CleanDCache_by_Addr before the DMA reads
  invalidate: boolean; // SCB_InvalidateDCache_by_Addr after the DMA writes
  noncacheable: boolean; // buffer in an MPU region marked non-cacheable
}

export interface CacheStep {
  text: string;
  cache: (number | null)[];
  dirty: boolean;
  ram: number[];
  who: 'cpu' | 'dma' | 'cache';
}

export interface CacheResult {
  steps: CacheStep[];
  got: number[];
  expected: number[];
  ok: boolean;
}

const OLD = [0x00, 0x00, 0x00, 0x00];

export function cacheScenario(dir: Direction, f: CacheFix): CacheResult {
  const steps: CacheStep[] = [];
  let ram = [...OLD];
  let cache: (number | null)[] = [null, null, null, null];
  let dirty = false;
  const snap = (text: string, who: CacheStep['who']) =>
    steps.push({ text, cache: [...cache], dirty, ram: [...ram], who });
  const cached = !f.noncacheable;

  if (dir === 'envio') {
    const msg = [0x41, 0x54, 0x0d, 0x0a]; // "AT\r\n"
    if (cached) {
      cache = [...ram];
      snap('O buffer foi lido antes, e a linha dele está na cache.', 'cache');
      cache = [...msg];
      dirty = true;
      snap(
        'A CPU escreve "AT\\r\\n" no buffer. Com cache write-back, os bytes ficam só na cache: a linha fica suja.',
        'cpu',
      );
      if (f.clean) {
        ram = cache.map((x) => x ?? 0);
        dirty = false;
        snap('SCB_CleanDCache_by_Addr: a linha suja é escrita na RAM.', 'cache');
      }
    } else {
      ram = [...msg];
      snap(
        'A CPU escreve "AT\\r\\n" no buffer. A região não é cacheável: vai direto para a RAM.',
        'cpu',
      );
    }
    snap('O DMA lê o buffer da RAM e manda pela UART.', 'dma');
    return { steps, got: [...ram], expected: msg, ok: ram.every((b, i) => b === msg[i]) };
  }

  const pkt = [0x4f, 0x4b, 0x0d, 0x0a]; // "OK\r\n"
  if (cached) {
    cache = [...ram];
    snap('O buffer foi lido antes, e a linha dele está na cache, com os bytes antigos.', 'cache');
  }
  ram = [...pkt];
  snap('O DMA recebe "OK\\r\\n" da UART e escreve na RAM. A cache não fica sabendo.', 'dma');
  if (cached && f.invalidate) {
    cache = [null, null, null, null];
    snap('SCB_InvalidateDCache_by_Addr: a linha é descartada da cache.', 'cache');
  }
  let got: number[];
  if (cached && cache[0] !== null) {
    got = cache.map((x) => x ?? 0);
    snap('A CPU lê o buffer. A linha está na cache: ela recebe os bytes antigos.', 'cpu');
  } else {
    got = [...ram];
    if (cached) cache = [...ram];
    snap(
      cached
        ? 'A CPU lê o buffer. A cache busca a linha na RAM: chegam os bytes do DMA.'
        : 'A CPU lê o buffer. A região não é cacheável: a leitura vai direto à RAM.',
      'cpu',
    );
  }
  return { steps, got, expected: pkt, ok: got.every((b, i) => b === pkt[i]) };
}

/** Flash wait states of a typical 168 MHz part at 3,3 V. */
export const FLASH_WS: readonly { upToMhz: number; ws: number }[] = [
  { upToMhz: 30, ws: 0 },
  { upToMhz: 60, ws: 1 },
  { upToMhz: 90, ws: 2 },
  { upToMhz: 120, ws: 3 },
  { upToMhz: 150, ws: 4 },
  { upToMhz: 168, ws: 5 },
];

export function waitStates(mhz: number): number {
  return (FLASH_WS.find((x) => mhz <= x.upToMhz) ?? FLASH_WS[FLASH_WS.length - 1]!).ws;
}

/** Effective MIPS with a fetch accelerator hit rate (0..1). */
export function effectiveMips(mhz: number, hitRate: number): number {
  const ws = waitStates(mhz);
  const cpi = 1 + (1 - hitRate) * ws;
  return Math.round((mhz / cpi) * 10) / 10;
}
