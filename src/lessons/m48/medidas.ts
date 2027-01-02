/**
 * Sizes measured for module 48 with the Arm GNU toolchain (arm-none-eabi-gcc
 * and g++ 13.2.1, newlib-nano 4.4), flags
 *   -Os -mcpu=cortex-m4 -mthumb -ffunction-sections -fdata-sections
 *   -Wl,--gc-sections --specs=nano.specs --specs=nosys.specs
 * plus -fno-exceptions -fno-rtti unless the row says otherwise. Each program
 * is a whole firmware (startup of newlib included), so rows can be compared
 * directly. Numbers change a little with the compiler version; the
 * proportions do not.
 *
 * `flash` is .text + .data (the initial values of .data live in flash) and
 * `ram` is .data + .bss, the same sums the lessons teach for the .map file.
 */

export interface Tamanho {
  /** Bytes of flash: text + data. */
  flash: number;
  /** Bytes of RAM: data + bss. */
  ram: number;
}

/** Builds a size from the three columns printed by arm-none-eabi-size. */
export function deSize(text: number, data: number, bss: number): Tamanho {
  return { flash: text + data, ram: data + bss };
}

export const TOOLCHAIN = 'arm-none-eabi-g++ 13.2, -Os, Cortex-M4, newlib-nano';

/** int main(void) { for (;;); } : what newlib and the startup cost alone. */
export const VAZIO = deSize(992, 8, 488);

/** Brazilian formatting of a byte count: 1.056 bytes, 12,7 kB, 289 kB. */
export function bytes(n: number): string {
  if (Math.abs(n) < 10_000) return `${n.toLocaleString('pt-BR')} bytes`;
  const k = n / 1024;
  return `${k.toLocaleString('pt-BR', { maximumFractionDigits: k < 100 ? 1 : 0 })} kB`;
}

/** Signed difference, "+88 bytes" or "−16 bytes" (true minus sign). */
export function diferenca(n: number): string {
  if (n === 0) return 'igual';
  return `${n > 0 ? '+' : '−'}${bytes(Math.abs(n))}`;
}
