/**
 * Lesson 40.9: a data logger with an I2C sensor and an SPI flash. Seven
 * builds carry one hardware or firmware defect each.
 */
import { crc8, humToRaw, rawToHum, rawToTemp, tempToRaw } from './driver';
import { PAGE, flashApply, freshFlash } from './spi';

export type LoggerBug =
  | 'nenhum'
  | 'sem-pullup'
  | 'endereco-8-bits'
  | 'sem-wren'
  | 'sem-apagar'
  | 'virada-de-pagina'
  | 'crc-ignorado'
  | 'modo-spi';

export const RECORD = 6;
export const READINGS: readonly [number, number][] = [
  [22.5, 48.0],
  [22.9, 47.5],
  [23.4, 46.8],
  [23.8, 46.1],
];

export interface LoggerRun {
  boot: string[];
  saved: string[];
  ok: boolean;
}

function record(i: number, t: number, h: number): number[] {
  const rt = tempToRaw(t);
  const rh = humToRaw(h);
  const body = [rt >> 8, rt & 0xff, rh >> 8, rh & 0xff, i];
  return [...body, crc8(body)];
}

function decode(mem: readonly number[], n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = mem.slice(i * RECORD, i * RECORD + RECORD);
    if (r.every((b) => b === 0xff)) {
      out.push(`#${i}: vazio`);
      continue;
    }
    const t = rawToTemp((r[0]! << 8) | r[1]!);
    const h = rawToHum((r[2]! << 8) | r[3]!);
    const ok = r[5] === crc8(r.slice(0, 5)) && r[4] === i;
    out.push(
      `#${i}: ${t.toFixed(1).replace('.', ',')} °C, ${h.toFixed(1).replace('.', ',')} %${ok ? '' : ' (registro corrompido)'}`,
    );
  }
  return out;
}

export function runLogger(bug: LoggerBug): LoggerRun {
  const boot: string[] = [];
  if (bug === 'modo-spi') {
    boot.push(
      'flash: ID lido 0x4E 0x80 0x2F, esperado 0xA7 0x40 0x17',
      'flash: memória desconhecida, registro desligado',
    );
    return { boot, saved: [], ok: false };
  }
  boot.push('flash: ID 0xA7 0x40 0x17, 8 MB');
  if (bug === 'sem-pullup') {
    boot.push('sensor: ERRO_BARRAMENTO (SDA e SCL em 0 V)');
    return { boot, saved: [], ok: false };
  }
  if (bug === 'endereco-8-bits') {
    boot.push('sensor: ERRO_NACK no endereço 0x08');
    return { boot, saved: [], ok: false };
  }
  boot.push('sensor: OK no endereço 0x44');
  // Old data from yesterday, which should have been erased.
  let mem = freshFlash();
  let wel = false;
  if (bug === 'sem-apagar') {
    for (let i = 0; i < 4; i++) {
      const r = record(i, 30 + i * 3, 70 - i * 5);
      mem = flashApply(mem, true, { op: 'program', addr: i * RECORD, data: r }).mem;
    }
  } else {
    mem = flashApply(mem, true, { op: 'erase', addr: 0 }).mem;
  }
  READINGS.forEach(([t, h], i) => {
    let tt = t;
    if (bug === 'crc-ignorado' && i === 2) {
      // a noisy byte flips the high byte of the temperature; the CRC would have caught it
      const raw = tempToRaw(t) ^ 0x4000;
      tt = rawToTemp(raw);
    }
    const r = record(i, tt, h);
    const addr = i * RECORD;
    if (bug !== 'sem-wren') wel = true;
    if (
      bug === 'virada-de-pagina' ||
      Math.floor(addr / PAGE) === Math.floor((addr + RECORD - 1) / PAGE)
    ) {
      const res = flashApply(mem, wel, { op: 'program', addr, data: r });
      mem = res.mem;
      wel = res.wel;
    } else {
      // Correct driver: split the write at the page boundary.
      const cut = PAGE - (addr % PAGE);
      let res = flashApply(mem, wel, { op: 'program', addr, data: r.slice(0, cut) });
      mem = res.mem;
      res = flashApply(mem, bug !== 'sem-wren', {
        op: 'program',
        addr: addr + cut,
        data: r.slice(cut),
      });
      mem = res.mem;
      wel = res.wel;
    }
  });
  const saved = decode(mem, READINGS.length);
  const expected = decode(
    READINGS.reduce((m, [t, h], i) => {
      const r = record(i, t, h);
      r.forEach((b, k) => (m[i * RECORD + k] = b));
      return m;
    }, freshFlash()),
    READINGS.length,
  );
  return { boot, saved, ok: saved.join('|') === expected.join('|') };
}

export interface LoggerCase {
  bug: Exclude<LoggerBug, 'nenhum'>;
  build: number;
  kind: 'hardware' | 'firmware';
  complaint: string;
  options: readonly string[];
  answer: number;
  explain: string;
}

export const LOGGER_CASES: readonly LoggerCase[] = [
  {
    bug: 'sem-pullup',
    build: 1,
    kind: 'hardware',
    complaint:
      'Placa nova, montada à mão. O sensor nunca responde. No analisador, SDA e SCL ficam em 0 o tempo todo.',
    options: [
      'Faltam os resistores de pull-up do I2C',
      'O endereço do sensor está errado',
      'O sensor está em modo de espera',
    ],
    answer: 0,
    explain:
      'I2C é open-drain: sem pull-up, nada leva as linhas a 3,3 V. Com pull-ups internos de 40 kΩ às vezes funciona devagar; o certo são resistores de 2,2 a 4,7 kΩ na placa.',
  },
  {
    bug: 'endereco-8-bits',
    build: 2,
    kind: 'firmware',
    complaint: 'O sensor não responde. No analisador: START, um byte 0x10 e NACK.',
    options: [
      'Faltam os pull-ups',
      'O firmware passou o endereço de 8 bits (0x88) para uma função que espera o de 7 (0x44)',
      'O sensor precisa de clock stretching',
    ],
    answer: 1,
    explain:
      'No fio saiu 0x10 = endereço 0x08 com escrita. É o engano de endereço mais comum em I2C; a captura 2 da aula anterior é o mesmo caso.',
  },
  {
    bug: 'sem-wren',
    build: 3,
    kind: 'firmware',
    complaint:
      'O registro parece funcionar: nenhum erro durante a gravação. Mas ao ler de volta, está tudo vazio.',
    options: [
      'A flash está queimada',
      'O firmware não manda o WRITE ENABLE antes de cada gravação',
      'O CS está invertido',
    ],
    answer: 1,
    explain:
      'Toda escrita e todo apagamento numa flash SPI precisam de um WREN (0x06) antes, e o WREN se desfaz sozinho depois de cada operação. Sem ele, a memória ignora o comando em silêncio.',
  },
  {
    bug: 'sem-apagar',
    build: 4,
    kind: 'firmware',
    complaint:
      'No primeiro dia os dados saem certos. No segundo, sem apagar a memória pelo computador, os valores saem absurdos.',
    options: [
      'O sensor descalibrou',
      'O firmware grava por cima dos dados antigos sem apagar o setor antes; gravar só transforma 1 em 0',
      'A flash está cheia',
    ],
    answer: 1,
    explain:
      'Numa flash NOR, gravar faz um E lógico com o que havia. Sem apagar (que põe tudo em 0xFF), o novo dado se mistura com o antigo. O firmware precisa apagar o setor antes, ou escrever só em área já apagada.',
  },
  {
    bug: 'virada-de-pagina',
    build: 5,
    kind: 'firmware',
    complaint:
      'Os dois primeiros registros saem certos na hora, mas o primeiro aparece corrompido depois que o terceiro é gravado.',
    options: [
      'A escrita de um registro passa do fim da página de 16 bytes e volta ao começo dela',
      'O CRC está errado',
      'Falta o WREN',
    ],
    answer: 0,
    explain:
      'O terceiro registro vai do byte 12 ao 17 e atravessa o fim da página (byte 15). A memória não passa para a próxima página: volta ao byte 0 da mesma, por cima do primeiro registro. O driver precisa dividir a gravação na fronteira da página.',
  },
  {
    bug: 'crc-ignorado',
    build: 6,
    kind: 'firmware',
    complaint:
      'Com o cabo do sensor comprido, aparece de vez em quando uma leitura absurda no meio de valores normais.',
    options: [
      'O sensor tem defeito',
      'O firmware não confere o CRC que o sensor manda com cada valor',
      'A flash troca bits',
    ],
    answer: 1,
    explain:
      'Um bit trocado pelo ruído muda o valor em dezenas de graus. O sensor manda um CRC de 8 bits depois de cada valor justamente para isso. Conferir e ler de novo custa nada.',
  },
  {
    bug: 'modo-spi',
    build: 7,
    kind: 'firmware',
    complaint:
      'Depois de uma "limpeza" no código do SPI, o registro nunca mais ligou: o boot diz "memória desconhecida".',
    options: [
      'A flash foi trocada por outra',
      'O modo SPI mudou e o ID da memória é lido com os bits deslocados',
      'O clock do SPI está lento',
    ],
    answer: 1,
    explain:
      'O ID 0x4E 0x80 0x2F é o certo (0xA7 0x40 0x17) deslocado de um bit: leitura na borda errada. Conferir o ID no boot é o que salvou o produto de gravar dados numa memória mal configurada.',
  },
];
