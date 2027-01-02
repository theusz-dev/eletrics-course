/**
 * Lesson 40.4: reading the ID of an SPI flash with the controller in the
 * right and the wrong mode, and a small NOR flash that behaves like the real
 * ones (write enable, erase to 0xFF, program only clears bits, page wrap).
 */
import { spiDecode, spiSamples, type Capture, type SpiMode } from '../embarcados/logica';

/** Fictitious JEDEC ID: manufacturer, memory type, capacity (2^0x17 = 8 MB). */
export const FLASH_ID = [0xa7, 0x40, 0x17] as const;
export const CMD_READ_ID = 0x9f;

export function readIdCapture(
  deviceMode: SpiMode,
  controllerMode: SpiMode,
): { capture: Capture; read: number[]; ok: boolean } {
  const s = spiSamples([CMD_READ_ID, 0, 0, 0], [0xff, ...FLASH_ID], deviceMode);
  const read = spiDecode(s.cs, s.sck, s.miso, controllerMode).slice(1);
  const ok = read.length === 3 && read.every((v, i) => v === FLASH_ID[i]);
  return {
    capture: {
      traces: [
        { name: 'CS', samples: s.cs },
        { name: 'SCK', samples: s.sck },
        { name: 'MOSI', samples: s.mosi },
        { name: 'MISO', samples: s.miso },
      ],
      annotations: [],
      dt: 1 / 8e6 / 6,
    },
    read,
    ok,
  };
}

export const PAGE = 16;
export const SECTOR = 64;
export const SIZE = 128;

export type FlashOp =
  | { op: 'wren' }
  | { op: 'erase'; addr: number }
  | { op: 'program'; addr: number; data: readonly number[] }
  | { op: 'read'; addr: number; length: number };

export interface FlashResult {
  mem: number[];
  wel: boolean;
  log: string[];
  read?: number[];
}

export function freshFlash(): number[] {
  return Array.from({ length: SIZE }, () => 0xff);
}

/** Applies one command to a copy of the memory, the way a NOR flash does. */
export function flashApply(mem: readonly number[], wel: boolean, cmd: FlashOp): FlashResult {
  const m = mem.slice();
  const log: string[] = [];
  const hx = (n: number) => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
  if (cmd.op === 'wren')
    return { mem: m, wel: true, log: ['WREN (0x06): liberou a próxima escrita ou apagamento.'] };
  if (cmd.op === 'read') {
    const read = Array.from({ length: cmd.length }, (_, i) => m[(cmd.addr + i) % SIZE]!);
    return {
      mem: m,
      wel,
      log: [`READ (0x03) em ${hx(cmd.addr)}: ${read.map(hx).join(' ')}`],
      read,
    };
  }
  if (!wel) {
    log.push(
      `${cmd.op === 'erase' ? 'ERASE' : 'PROGRAM'} ignorado: faltou o WREN antes. A memória não avisa; só não grava.`,
    );
    return { mem: m, wel, log };
  }
  if (cmd.op === 'erase') {
    const base = Math.floor(cmd.addr / SECTOR) * SECTOR;
    for (let i = base; i < base + SECTOR; i++) m[i] = 0xff;
    log.push(`SECTOR ERASE (0x20) em ${hx(base)}: ${SECTOR} bytes voltaram a 0xFF.`);
    return { mem: m, wel: false, log };
  }
  const page = Math.floor(cmd.addr / PAGE) * PAGE;
  let wrapped = false;
  cmd.data.forEach((v, i) => {
    let a = cmd.addr + i;
    if (a >= page + PAGE) {
      a = page + ((a - page) % PAGE);
      wrapped = true;
    }
    m[a] = m[a]! & v; // programming can only turn 1s into 0s
  });
  log.push(`PAGE PROGRAM (0x02) em ${hx(cmd.addr)}: ${cmd.data.length} bytes.`);
  if (wrapped)
    log.push(
      'A escrita passou do fim da página e voltou ao começo dela, por cima dos primeiros bytes.',
    );
  return { mem: m, wel: false, log };
}
