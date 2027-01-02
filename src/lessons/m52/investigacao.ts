/**
 * Lesson 52.8 (workshop): a second course board, a four-probe temperature
 * logger, with no schematic and no source. The student collects evidence in
 * the order of the module (chips, serial pads, baud rate, boot log, strings,
 * protocol) and the widget writes the report. The serial answers with the
 * logger protocol below; the boot log is a real 8N1 waveform decoded by the
 * 52.3 model. Pure, tested in m52.test.ts.
 */
import { onda, type Onda } from './uart';

export const LOGGER = {
  baud: 57_600,
  intervaloMin: 10,
  intervaloMax: 3600,
  dumpMax: 16,
  flashMB: 8,
  padTx: 2,
};

export const BOOT_LOGGER = 'LOGGER-T4 fw 0.9\r\nflash EF4017\r\nintervalo 60 s\r\n> ';
export const ONDA_LOGGER: Onda = onda(BOOT_LOGGER, LOGGER.baud);

export const CHIPS_LOGGER = [
  {
    ref: 'U1',
    encapsulamento: 'UFQFPN-48 (7 × 7 mm, sem terminais aparentes)',
    marcacao: 'STM32F411 CEU6',
  },
  { ref: 'U2', encapsulamento: 'SOIC-8 largo', marcacao: '25Q64JVSIQ' },
  { ref: 'U3', encapsulamento: 'SOT-23-5', marcacao: 'código curto de 4 caracteres' },
];

/** Multimeter readings on the 4 pads of J2, as the student would write them. */
export const MEDIDAS_J2 = [
  { pad: 1, desligada: 'bipa com o terra', ligada: '0,00 V' },
  { pad: 2, desligada: 'aberto', ligada: '3,1 V, o último dígito dança no boot' },
  { pad: 3, desligada: 'aberto', ligada: '3,29 V, parado' },
  { pad: 4, desligada: 'bipa com a saída de U3', ligada: '3,30 V, parado' },
];

/** The shortest pulse the logic analyzer measures on pad 2 (µs). */
export const PULSO_LOGGER_US = 1e6 / LOGGER.baud;

export const STRINGS_LOGGER = [
  'LOGGER-T4 fw 0.9',
  'ID?',
  'TEMP?',
  'INTERVALO',
  'DUMP',
  'T%u=%d.%02u',
  'OK',
  'ERRO faixa',
  'ERRO comando',
  'SN %06lu',
];

export interface EstadoLogger {
  intervalo: number;
}

export const loggerNovo = (): EstadoLogger => ({ intervalo: 60 });

/** Fixed readings of the four probes, in hundredths of a degree. */
const TEMPERATURAS = [2450, 2512, 1875, -320];
const fmt = (c: number) =>
  `${c < 0 ? '-' : ''}${Math.trunc(Math.abs(c) / 100)}.${String(Math.abs(c) % 100).padStart(2, '0')}`;

type Linha = { kind: 'out' | 'err'; text: string };

/** What the logger answers to one line. */
export function logger(linha: string, s: EstadoLogger): { estado: EstadoLogger; linhas: Linha[] } {
  const [cmdRaw = '', arg, extra] = linha.trim().split(/\s+/);
  const cmd = cmdRaw.toUpperCase();
  const out = (text: string): Linha => ({ kind: 'out', text });
  const err = (text: string): Linha => ({ kind: 'err', text });
  if (cmd === '') return { estado: s, linhas: [] };
  const num = arg !== undefined && /^\d+$/.test(arg) ? Number(arg) : undefined;
  switch (cmd) {
    case 'ID?':
      return { estado: s, linhas: [out('LOGGER-T4 SN 000123 fw 0.9')] };
    case 'TEMP?':
      return {
        estado: s,
        linhas: [out(TEMPERATURAS.map((t, i) => `T${i + 1}=${fmt(t)}`).join(' '))],
      };
    case 'INTERVALO':
      if (arg === undefined) return { estado: s, linhas: [out(`INTERVALO ${s.intervalo}`)] };
      if (num === undefined || extra !== undefined)
        return { estado: s, linhas: [err('ERRO faixa')] };
      if (num < LOGGER.intervaloMin || num > LOGGER.intervaloMax)
        return { estado: s, linhas: [err('ERRO faixa')] };
      return { estado: { intervalo: num }, linhas: [out('OK')] };
    case 'DUMP': {
      if (num === undefined || num < 1 || num > LOGGER.dumpMax)
        return { estado: s, linhas: [err('ERRO faixa')] };
      const linhas: Linha[] = [];
      for (let k = num; k >= 1; k--) {
        const t = TEMPERATURAS.map((c, i) => fmt(c - k * (i + 1) * 3)).join(';');
        linhas.push(out(`-${k * s.intervalo}s;${t}`));
      }
      return { estado: s, linhas };
    }
    default:
      return { estado: s, linhas: [err('ERRO comando')] };
  }
}

export interface Campo {
  id: string;
  rotulo: string;
  tipo: 'numero' | 'escolha';
  opcoes?: string[];
  resposta: number | string;
  unidade?: string;
  /** Where the evidence is, shown when the answer is wrong. */
  dica: string;
}

export const CAMPOS: Campo[] = [
  {
    id: 'mcu',
    rotulo: 'Núcleo do microcontrolador U1',
    tipo: 'escolha',
    opcoes: ['ARM Cortex-M0+', 'ARM Cortex-M4', 'Xtensa (ESP32)'],
    resposta: 'ARM Cortex-M4',
    dica: 'A marcação STM32F411 indica a família F4; a folha de dados diz qual é o núcleo.',
  },
  {
    id: 'flash',
    rotulo: 'Capacidade da flash U2',
    tipo: 'numero',
    resposta: LOGGER.flashMB,
    unidade: 'MB',
    dica: '25Q64 é 64 Mbit. O boot também mostra o JEDEC ID: 0x17 = 2^23 bytes.',
  },
  {
    id: 'tx',
    rotulo: 'Pad de J2 que é o TX da placa',
    tipo: 'numero',
    resposta: LOGGER.padTx,
    dica: 'É o único pad cuja tensão dança durante o boot.',
  },
  {
    id: 'baud',
    rotulo: 'Baud rate',
    tipo: 'numero',
    resposta: LOGGER.baud,
    unidade: 'bit/s',
    dica: 'Menor pulso de 17,36 µs: 1 / 17,36 µs ≈ 57.600 bit/s.',
  },
  {
    id: 'intervaloMin',
    rotulo: 'Menor intervalo aceito',
    tipo: 'numero',
    resposta: LOGGER.intervaloMin,
    unidade: 's',
    dica: 'Teste INTERVALO com valores cada vez menores até aparecer ERRO faixa.',
  },
  {
    id: 'intervaloMax',
    rotulo: 'Maior intervalo aceito',
    tipo: 'numero',
    resposta: LOGGER.intervaloMax,
    unidade: 's',
    dica: 'Uma hora? Teste 3600 e 3601.',
  },
  {
    id: 'dumpMax',
    rotulo: 'Máximo de registros num DUMP',
    tipo: 'numero',
    resposta: LOGGER.dumpMax,
    dica: 'Teste DUMP com 8, 16, 17…',
  },
];

export type Respostas = Record<string, string | undefined>;

export function confere(c: Campo, valor: string | undefined): boolean {
  if (valor === undefined || valor.trim() === '') return false;
  if (c.tipo === 'escolha') return valor === c.resposta;
  const n = Number(valor.replace(/\./g, '').replace(',', '.'));
  return n === c.resposta;
}

const br = (n: number) => n.toLocaleString('pt-BR');

/** The Markdown report, with what the student found. */
export function relatorio(r: Respostas): string {
  const v = (id: string) => {
    const c = CAMPOS.find((x) => x.id === id)!;
    const val = r[id];
    if (!val) return '(não investigado)';
    const shown = c.tipo === 'numero' && !Number.isNaN(Number(val)) ? br(Number(val)) : val;
    return `${shown}${c.unidade ? ` ${c.unidade}` : ''}${confere(c, val) ? '' : ' (conferir)'}`;
  };
  return [
    '# Placa LOGGER-T4: relatório de engenharia reversa',
    '',
    'Placa do curso, analisada com autorização, sem esquema e sem código-fonte.',
    '',
    '## Hardware',
    '',
    `- U1: STM32F411 CEU6, núcleo ${v('mcu')}`,
    `- U2: flash SPI 25Q64JVSIQ, ${v('flash')}`,
    '- U3: regulador de 3,3 V (SOT-23-5)',
    '',
    '## Porta serial (J2)',
    '',
    `- TX no pad ${v('tx')}; pad 1 terra, pad 4 3,3 V, o outro é o RX`,
    `- ${v('baud')}, 8N1, níveis de 3,3 V`,
    '',
    '## Protocolo',
    '',
    'Uma linha por comando, terminada em \\n.',
    '',
    '| Comando | Resposta |',
    '| --- | --- |',
    '| `ID?` | `LOGGER-T4 SN 000123 fw 0.9` |',
    '| `TEMP?` | `T1=24.50 T2=25.12 T3=18.75 T4=-3.20` (°C) |',
    `| \`INTERVALO n\` | \`OK\`; n de ${v('intervaloMin')} a ${v('intervaloMax')}, senão \`ERRO faixa\` |`,
    '| `INTERVALO` | o intervalo atual |',
    `| \`DUMP n\` | os n últimos registros, n até ${v('dumpMax')} |`,
    '| outro | `ERRO comando` |',
  ].join('\n');
}
