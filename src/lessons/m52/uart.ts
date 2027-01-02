/**
 * Lesson 52.3: finding the serial port on the J3 pads. Each pad answers the
 * multimeter (continuity to ground with the board off, DC voltage at boot) and
 * the logic analyzer (a capture of the boot). The TX capture is a real 8N1
 * waveform of the boot message; `decode` samples it at any baud rate, so a
 * wrong rate gives the same garbage a real terminal would. Pure, tested.
 */

export type Papel = 'gnd' | 'vcc' | 'tx' | 'rx';

export interface Pad {
  /** Pad number on the silkscreen (1 to 4). */
  n: number;
  papel: Papel;
}

/** The pads in board order. The student does not see `papel`. */
export const PADS_J3: Pad[] = [
  { n: 1, papel: 'vcc' },
  { n: 2, papel: 'rx' },
  { n: 3, papel: 'tx' },
  { n: 4, papel: 'gnd' },
];

export const PAPEIS: { id: Papel; texto: string }[] = [
  { id: 'gnd', texto: 'GND (terra)' },
  { id: 'vcc', texto: 'VCC (3,3 V)' },
  { id: 'tx', texto: 'TX da placa' },
  { id: 'rx', texto: 'RX da placa' },
];

export const BAUD_REAL = 115_200;
export const BAUDS = [9_600, 19_200, 38_400, 57_600, 115_200, 230_400];

export const MENSAGEM_BOOT = 'CTRL-4 v1.3\r\nflash EF4016 ok\r\n> ';

/** Multimeter, board off: continuity (beep) between the pad and ground. */
export function continuidade(p: Papel): 'bipa' | 'aberto' {
  return p === 'gnd' ? 'bipa' : 'aberto';
}

/** Multimeter, board off: beep between the pad and the regulator output. */
export function continuidadeRegulador(p: Papel): 'bipa' | 'aberto' {
  return p === 'vcc' ? 'bipa' : 'aberto';
}

/**
 * Multimeter, DC volts, reading during the boot log. TX idles at 3,3 V but
 * spends part of the time low while the log goes out; the meter averages a
 * few hundred milliseconds, so it shows a little less (typical 3,0 to 3,2 V)
 * and the last digit wanders. RX is held high by the microcontroller's pull-up.
 */
export function tensaoNoBoot(p: Papel): { volts: number; oscila: boolean } {
  switch (p) {
    case 'gnd':
      return { volts: 0, oscila: false };
    case 'vcc':
      return { volts: 3.3, oscila: false };
    case 'rx':
      return { volts: 3.29, oscila: false };
    case 'tx':
      return { volts: 3.05, oscila: true };
  }
}

/** 8N1 frame bits of one byte: start (0), 8 data bits LSB first, stop (1). */
export function quadro(byte: number): number[] {
  const bits = [0];
  for (let i = 0; i < 8; i++) bits.push((byte >> i) & 1);
  bits.push(1);
  return bits;
}

export interface Onda {
  /** Level changes: [time in µs, new level]. Starts high at t = 0. */
  bordas: [number, number][];
  /** Total duration (µs). */
  duracao: number;
}

/**
 * Waveform of `text` sent at `baud`, after `idleBits` of idle line, with one
 * idle bit between bytes (typical of a firmware that sends byte by byte).
 */
export function onda(text: string, baud: number, idleBits = 20, gapBits = 1): Onda {
  const bit = 1e6 / baud;
  const levels: number[] = Array(idleBits).fill(1);
  for (const ch of text) {
    levels.push(...quadro(ch.charCodeAt(0)));
    for (let k = 0; k < gapBits; k++) levels.push(1);
  }
  levels.push(...Array(idleBits).fill(1));
  const bordas: [number, number][] = [];
  let prev = 1;
  levels.forEach((l, i) => {
    if (l !== prev) bordas.push([i * bit, l]);
    prev = l;
  });
  return { bordas, duracao: levels.length * bit };
}

/** Level of the waveform at time t (µs). */
export function nivel(o: Onda, t: number): number {
  let l = 1;
  for (const [tb, nl] of o.bordas) {
    if (tb > t) break;
    l = nl;
  }
  return l;
}

/** Shortest time between two edges (µs): one bit at the real baud rate. */
export function menorPulso(o: Onda): number {
  let min = Infinity;
  for (let i = 1; i < o.bordas.length; i++) {
    min = Math.min(min, o.bordas[i]![0] - o.bordas[i - 1]![0]);
  }
  return min;
}

/** Baud rate from the shortest pulse, rounded to the nearest standard rate. */
export function baudDoPulso(us: number): { calculado: number; padrao: number } {
  const calculado = 1e6 / us;
  const padrao = BAUDS.reduce((a, b) =>
    Math.abs(b - calculado) < Math.abs(a - calculado) ? b : a,
  );
  return { calculado, padrao };
}

export interface Decodificado {
  /** Printable text; bytes outside ASCII show as '·'. */
  texto: string;
  bytes: number[];
  /** Frames whose stop bit was 0. */
  errosDeQuadro: number;
}

/** Decode a waveform as a UART receiver at `baud` would, sampling mid-bit. */
export function decode(o: Onda, baud: number): Decodificado {
  const bit = 1e6 / baud;
  const bytes: number[] = [];
  let erros = 0;
  let t = 0;
  const step = bit / 16; // a real UART oversamples 16 times
  while (t < o.duracao - 10 * bit) {
    if (nivel(o, t) === 0 && nivel(o, t - step) === 1) {
      if (nivel(o, t + bit / 2) !== 0) {
        t += step;
        continue; // glitch, not a start bit
      }
      let b = 0;
      for (let i = 0; i < 8; i++) b |= nivel(o, t + bit * (1.5 + i)) << i;
      if (nivel(o, t + bit * 9.5) !== 1) erros++;
      bytes.push(b);
      t += bit * 9.5;
    } else t += step;
  }
  const texto = bytes
    .map((b) =>
      b === 13 ? '' : b === 10 ? '\n' : b >= 32 && b < 127 ? String.fromCharCode(b) : '·',
    )
    .join('');
  return { texto, bytes, errosDeQuadro: erros };
}

export const ONDA_TX = onda(MENSAGEM_BOOT, BAUD_REAL);

/** The capture on each pad: TX has the boot message, the others are flat. */
export function captura(p: Papel): Onda | 'alto' | 'baixo' {
  if (p === 'tx') return ONDA_TX;
  return p === 'gnd' ? 'baixo' : 'alto';
}
