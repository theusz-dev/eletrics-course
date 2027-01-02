/**
 * Lesson 39.3: boot (strapping) pins.
 *
 * ESP32 (the classic one): at reset the chip latches GPIO0, GPIO2, GPIO4,
 * GPIO5, GPIO12 (MTDI) and GPIO15 (MTDO). The ROM prints them as the "boot"
 * byte, with bit 5 = GPIO12, bit 4 = GPIO0, bit 3 = GPIO2, bit 2 = GPIO4,
 * bit 1 = GPIO15 and bit 0 = GPIO5, which gives the familiar 0x13 of a
 * normal boot, 0x3 of the download mode and 0x33 with GPIO12 high.
 * - GPIO0 low: download mode (the ROM waits for the flashing tool).
 * - GPIO12 high: the flash supply (VDD_SDIO) goes to 1,8 V; a 3,3 V flash
 *   cannot be read and the ROM loops on "flash read err".
 * - GPIO15 low: the ROM boot log is silenced; the program still runs.
 * GPIO2 and GPIO4/5 are kept at their defaults here (see the lesson text).
 *
 * STM32: BOOT0 sampled at reset; 0 runs the flash, 1 runs the system
 * bootloader. A floating BOOT0 reads whatever the noise gives: the model uses
 * a fixed sequence so the lesson and the tests see the same thing.
 */

export type Gpio0 = 'solto' | 'botao';
export type Gpio12 = 'solto' | 'pullup';
export type Gpio15 = 'solto' | 'terra';

export interface Esp32Straps {
  gpio0: Gpio0;
  gpio12: Gpio12;
  gpio15: Gpio15;
}

export type ModoEsp32 = 'normal' | 'gravacao' | 'erro-flash' | 'silencioso';

export interface BootEsp32 {
  modo: ModoEsp32;
  /** The boot byte the ROM prints. */
  byte: number;
  log: string[];
  /** The user program runs. */
  roda: boolean;
}

const ETS = 'ets Jun  8 2016 00:22:57';

export function bootByte(s: Esp32Straps): number {
  const g12 = s.gpio12 === 'pullup' ? 1 : 0;
  const g0 = s.gpio0 === 'botao' ? 0 : 1;
  const g2 = 0;
  const g4 = 0;
  const g15 = s.gpio15 === 'terra' ? 0 : 1;
  const g5 = 1;
  return (g12 << 5) | (g0 << 4) | (g2 << 3) | (g4 << 2) | (g15 << 1) | g5;
}

const hex = (n: number) => `0x${n.toString(16)}`;

export function bootEsp32(s: Esp32Straps): BootEsp32 {
  const byte = bootByte(s);
  const silencioso = s.gpio15 === 'terra';
  if (s.gpio0 === 'botao') {
    return {
      modo: 'gravacao',
      byte,
      roda: false,
      log: [
        ETS,
        '',
        `rst:0x1 (POWERON_RESET),boot:${hex(byte)} (DOWNLOAD_BOOT(UART0/UART1/SDIO_REI_REO_V2))`,
        'waiting for download',
        '(o chip espera o programa de gravação; o seu firmware não roda)',
      ],
    };
  }
  if (s.gpio12 === 'pullup') {
    const linha = (rst: string) => `rst:${rst},boot:${hex(byte)} (SPI_FAST_FLASH_BOOT)`;
    return {
      modo: 'erro-flash',
      byte,
      roda: false,
      log: silencioso
        ? ['(nada aparece: o GPIO15 em 0 cala a ROM, e o firmware também não roda)']
        : [
            ETS,
            '',
            linha('0x1 (POWERON_RESET)'),
            '!flash read err, 1000',
            'ets_main.c 371 ',
            ETS,
            '',
            linha('0x10 (RTCWDT_RTC_RESET)'),
            '!flash read err, 1000',
            '(repete para sempre: a flash recebeu 1,8 V e não responde)',
          ],
    };
  }
  const app = ['I (325) app: placa do sensor, versão 1.0', 'I (330) app: olá!'];
  if (silencioso) {
    return {
      modo: 'silencioso',
      byte,
      roda: true,
      log: ['(a ROM ficou calada: GPIO15 em 0)', ...app],
    };
  }
  return {
    modo: 'normal',
    byte,
    roda: true,
    log: [
      ETS,
      '',
      `rst:0x1 (POWERON_RESET),boot:${hex(byte)} (SPI_FAST_FLASH_BOOT)`,
      'configsip: 0, SPIWP:0xee',
      '(…carregando o bootloader da flash…)',
      'I (31) boot: ESP-IDF 2nd stage bootloader',
      ...app,
    ],
  };
}

export type Boot0 = 'pulldown' | 'solto' | 'pullup';

/**
 * Level read by a floating BOOT0 on each reset: noise, humidity and a finger
 * nearby decide. Fixed sequence, so "às vezes funciona" is reproducible.
 */
export const FLUTUANDO = [0, 0, 1, 0, 1, 1, 0, 0, 0, 1] as const;

export function leituraBoot0(b: Boot0, reset: number): 0 | 1 {
  if (b === 'pulldown') return 0;
  if (b === 'pullup') return 1;
  return FLUTUANDO[reset % FLUTUANDO.length]!;
}

export function bootStm32(b: Boot0, reset: number) {
  const nivel = leituraBoot0(b, reset);
  return {
    nivel,
    destino: nivel === 0 ? ('flash' as const) : ('bootloader' as const),
    texto:
      nivel === 0
        ? 'BOOT0 leu 0: o processador começou no endereço da flash e o seu firmware rodou. O LED pisca.'
        : 'BOOT0 leu 1: o processador começou no bootloader da memória de sistema, que espera um programa pela serial ou pelo USB. O LED fica parado e nada sai na serial.',
  };
}

/**
 * Load capacitors of a crystal: C_L = C1·C2/(C1+C2) + C_stray, with C1 = C2
 * gives C1 = 2·(C_L − C_stray).
 */
export function capacitorDeCarga(cl: number, stray: number): number {
  return 2 * (cl - stray);
}
