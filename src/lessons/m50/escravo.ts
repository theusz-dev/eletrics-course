/**
 * Lessons 50.3 and 50.8: the firmware side of a Modbus RTU server (slave), a
 * temperature transmitter made for the course. The CRC is the real Modbus
 * CRC-16 (shared with lesson 29.8); function codes, exception codes and the
 * t1.5 / t3.5 timing follow the Modbus over serial line specification. The
 * register map is ours: every manufacturer documents its own. Pure, tested.
 */
import { crc16, withCrc } from '../m29/modbus';

export { crc16, withCrc };

export const hex2 = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
export const hexBytes = (bytes: readonly number[]) => bytes.map(hex2).join(' ');

/** Bits per character on the line: start, 8 data, parity (or 2nd stop), stop. */
export const BITS_POR_CARACTERE = 11;

/** Character time and the two silences of Modbus RTU, in ms. */
export function tempos(baud: number): { caractere: number; t15: number; t35: number } {
  const caractere = (BITS_POR_CARACTERE * 1000) / baud;
  // Above 19.200 bit/s the specification fixes 750 µs and 1,75 ms.
  if (baud > 19200) return { caractere, t15: 0.75, t35: 1.75 };
  return { caractere, t15: 1.5 * caractere, t35: 3.5 * caractere };
}

/** Time a frame of `n` bytes takes on the line, ms. */
export const duracao = (n: number, baud: number) => n * tempos(baud).caractere;

export const EXCECOES: Record<number, string> = {
  1: 'função não suportada',
  2: 'endereço de registrador inválido',
  3: 'valor inválido',
  4: 'falha no aparelho',
};

// --- The transmitter ---------------------------------------------------------

/** Holding registers (functions 03, 06 and 16). */
export const HOLDING = [
  { reg: 0, nome: 'Endereço Modbus', unidade: '1 a 247', min: 1, max: 247 },
  {
    reg: 1,
    nome: 'Taxa (0 = 9.600, 1 = 19.200, 2 = 38.400, 3 = 115.200)',
    unidade: 'código',
    min: 0,
    max: 3,
  },
  { reg: 2, nome: 'Ajuste de calibração', unidade: '0,01 °C, com sinal', min: -500, max: 500 },
  { reg: 3, nome: 'Filtro', unidade: '0,1 s', min: 0, max: 100 },
  {
    reg: 4,
    nome: 'Alarme de temperatura alta',
    unidade: '0,01 °C, com sinal',
    min: -4000,
    max: 15000,
  },
] as const;

/** Input registers (function 04), read only. */
export const INPUT = [
  { reg: 0, nome: 'Temperatura', unidade: '0,01 °C, com sinal (int16)' },
  {
    reg: 1,
    nome: 'Estado',
    unidade: 'bit 0: sensor aberto · bit 1: em curto · bit 2: alarme alto',
  },
  { reg: 2, nome: 'Horas de operação, palavra alta', unidade: 'uint32 em 2 registradores' },
  { reg: 3, nome: 'Horas de operação, palavra baixa', unidade: '' },
  { reg: 4, nome: 'Quadros com CRC errado', unidade: 'contador de diagnóstico' },
] as const;

export interface Transmissor {
  endereco: number;
  holding: number[];
  /** Raw sensor reading, 0,01 °C. */
  bruto: number;
  horas: number;
  crcErrados: number;
}

export function transmissorNovo(): Transmissor {
  return { endereco: 1, holding: [1, 1, 0, 10, 8000], bruto: 2312, horas: 70_000, crcErrados: 0 };
}

const u16 = (v: number) => ((v % 65536) + 65536) % 65536;
const s16 = (v: number) => (v >= 32768 ? v - 65536 : v);

/** What functions 04 reads: temperature with the calibration applied, etc. */
export function inputRegs(t: Transmissor): number[] {
  const temp = t.bruto + s16(u16(t.holding[2]!));
  const alarme = temp > s16(u16(t.holding[4]!)) ? 4 : 0;
  return [u16(temp), alarme, (t.horas >>> 16) & 0xffff, t.horas & 0xffff, t.crcErrados & 0xffff];
}

// --- Requests -----------------------------------------------------------------

export interface Pedido {
  endereco: number;
  funcao: number;
  registrador: number;
  /** Fn 03/04: how many. Fn 06: the value. Fn 16: the values. */
  quantidade?: number;
  valor?: number;
  valores?: number[];
}

export function montarPedido(p: Pedido): number[] {
  const be = (v: number) => [(u16(v) >> 8) & 0xff, u16(v) & 0xff];
  const head = [p.endereco, p.funcao, ...be(p.registrador)];
  if (p.funcao === 6) return withCrc([...head, ...be(p.valor ?? 0)]);
  if (p.funcao === 16) {
    const vs = p.valores ?? [];
    return withCrc([...head, ...be(vs.length), vs.length * 2, ...vs.flatMap(be)]);
  }
  return withCrc([...head, ...be(p.quantidade ?? 1)]);
}

export function crcConfere(q: readonly number[]): boolean {
  if (q.length < 4) return false;
  const c = crc16(q.slice(0, -2));
  return q[q.length - 2] === (c & 0xff) && q[q.length - 1] === c >> 8;
}

// --- The server firmware ---------------------------------------------------------

export type Motivo = 'resposta' | 'excecao' | 'incompleto' | 'outro-endereco' | 'crc' | 'broadcast';

export interface Etapa {
  texto: string;
  ok: boolean;
}

export interface Atendimento {
  motivo: Motivo;
  etapas: Etapa[];
  resposta: number[] | null;
  excecao?: number;
  estado: Transmissor;
}

const word = (q: readonly number[], i: number) => ((q[i]! << 8) | q[i + 1]!) >>> 0;

/** Runs one complete request (CRC already checked); returns data or an exception code. */
function executar(
  q: readonly number[],
  t: Transmissor,
): { dados?: number[]; excecao?: number; estado: Transmissor } {
  const fn = q[1]!;
  if (fn === 3 || fn === 4) {
    const ini = word(q, 2);
    const n = word(q, 4);
    if (n < 1 || n > 125) return { excecao: 3, estado: t };
    const regs = fn === 3 ? t.holding : inputRegs(t);
    if (ini + n > regs.length) return { excecao: 2, estado: t };
    const vals = regs.slice(ini, ini + n).map(u16);
    return {
      dados: [fn, n * 2, ...vals.flatMap((v) => [v >> 8, v & 0xff])],
      estado: t,
    };
  }
  if (fn === 6 || fn === 16) {
    const ini = word(q, 2);
    const vals =
      fn === 6 ? [word(q, 4)] : Array.from({ length: word(q, 4) }, (_, i) => word(q, 7 + 2 * i));
    if (fn === 16 && (vals.length < 1 || q[6] !== vals.length * 2))
      return { excecao: 3, estado: t };
    if (ini + vals.length > HOLDING.length) return { excecao: 2, estado: t };
    for (let i = 0; i < vals.length; i++) {
      const def = HOLDING[ini + i]!;
      const v = def.min < 0 ? s16(vals[i]!) : vals[i]!;
      if (v < def.min || v > def.max) return { excecao: 3, estado: t };
    }
    const holding = [...t.holding];
    vals.forEach((v, i) => {
      const def = HOLDING[ini + i]!;
      holding[ini + i] = def.min < 0 ? s16(v) : v;
    });
    const estado = { ...t, holding, endereco: holding[0]! };
    // 06 echoes the request; 16 answers with the start and the quantity.
    return { dados: fn === 6 ? [...q.slice(1, 6)] : [16, ...q.slice(2, 6)], estado };
  }
  return { excecao: 1, estado: t };
}

/** The server receives one frame, as delimited by the silences on the line. */
export function atender(q: readonly number[], t: Transmissor, incompleto = false): Atendimento {
  const etapas: Etapa[] = [];
  if (incompleto || q.length < 4) {
    etapas.push({
      texto: 'Pausa maior que t1,5 no meio do quadro: quadro incompleto, descartado',
      ok: false,
    });
    return { motivo: 'incompleto', etapas, resposta: null, estado: t };
  }
  etapas.push({ texto: `Silêncio de t3,5: quadro de ${q.length} bytes completo`, ok: true });
  const addr = q[0]!;
  if (addr !== t.endereco && addr !== 0) {
    etapas.push({
      texto: `Endereço ${addr}: não é para mim (sou o ${t.endereco}), fico quieto`,
      ok: false,
    });
    return { motivo: 'outro-endereco', etapas, resposta: null, estado: t };
  }
  etapas.push({
    texto: addr === 0 ? 'Endereço 0: broadcast, para todos' : `Endereço ${addr}: é para mim`,
    ok: true,
  });
  if (!crcConfere(q)) {
    etapas.push({
      texto: 'CRC não confere: descarto, conto no diagnóstico e não respondo',
      ok: false,
    });
    return {
      motivo: 'crc',
      etapas,
      resposta: null,
      estado: { ...t, crcErrados: t.crcErrados + 1 },
    };
  }
  etapas.push({ texto: 'CRC confere', ok: true });
  const r = executar(q, t);
  if (addr === 0) {
    etapas.push({
      texto:
        r.excecao === undefined
          ? 'Executei a escrita; broadcast nunca tem resposta'
          : 'Pedido inválido; broadcast nunca tem resposta, nem exceção',
      ok: r.excecao === undefined,
    });
    return { motivo: 'broadcast', etapas, resposta: null, estado: r.estado };
  }
  if (r.excecao !== undefined) {
    etapas.push({
      texto: `Função ${q[1]}: ${EXCECOES[r.excecao]}. Respondo com a exceção ${r.excecao}`,
      ok: false,
    });
    return {
      motivo: 'excecao',
      etapas,
      resposta: withCrc([addr, (q[1]! | 0x80) & 0xff, r.excecao]),
      excecao: r.excecao,
      estado: r.estado,
    };
  }
  etapas.push({ texto: `Função ${q[1]} executada, resposta montada`, ok: true });
  return { motivo: 'resposta', etapas, resposta: withCrc([addr, ...r.dados!]), estado: r.estado };
}

/**
 * Splits the bytes on the line into frames, as the server's timer sees them:
 * a gap ≥ t3.5 ends a frame, a gap between t1.5 and t3.5 marks it incomplete.
 * `gaps[i]` is the silence before byte i, ms.
 */
export function delimitar(
  bytes: readonly number[],
  gaps: readonly number[],
  baud: number,
): { bytes: number[]; incompleto: boolean }[] {
  const { t15, t35 } = tempos(baud);
  const out: { bytes: number[]; incompleto: boolean }[] = [];
  let cur: { bytes: number[]; incompleto: boolean } | null = null;
  bytes.forEach((b, i) => {
    const g = gaps[i] ?? 0;
    if (!cur || g >= t35) {
      if (cur) out.push(cur);
      cur = { bytes: [], incompleto: false };
    } else if (g > t15) {
      cur.incompleto = true;
    }
    cur.bytes.push(b);
  });
  if (cur) out.push(cur);
  return out;
}

// --- One exchange with the simulated master --------------------------------------

export interface Defeitos {
  /** Noise flips one bit of this byte index. */
  bitTrocado?: number;
  /** Pause inside the request, before this byte index, ms. */
  pausa?: { antes: number; ms: number };
  /** The firmware writes to flash before answering, ms. */
  atrasoMs?: number;
}

export interface Troca {
  pedido: number[];
  naLinha: number[];
  quadros: { bytes: number[]; incompleto: boolean }[];
  atendimentos: Atendimento[];
  resposta: number[] | null;
  /** ms from the end of the request to the end of the response. */
  tempoResposta: number | null;
  timeoutMs: number;
  resultado: 'ok' | 'excecao' | 'sem-resposta' | 'tarde' | 'broadcast';
  estado: Transmissor;
}

/** Typical time the firmware takes to parse and build the answer, ms. */
export const PROCESSAMENTO_MS = 1;

export function trocar(
  p: Pedido,
  t: Transmissor,
  baud: number,
  d: Defeitos = {},
  timeoutMs = 100,
): Troca {
  const pedido = montarPedido(p);
  const naLinha = [...pedido];
  if (d.bitTrocado !== undefined && d.bitTrocado < naLinha.length)
    naLinha[d.bitTrocado] = naLinha[d.bitTrocado]! ^ 0x04;
  const gaps = naLinha.map((_, i) => (d.pausa && i === d.pausa.antes ? d.pausa.ms : 0));
  const quadros = delimitar(naLinha, gaps, baud);
  let estado = t;
  const atendimentos: Atendimento[] = [];
  let resposta: number[] | null = null;
  for (const q of quadros) {
    const a = atender(q.bytes, estado, q.incompleto);
    atendimentos.push(a);
    estado = a.estado;
    if (a.resposta) resposta = a.resposta;
  }
  const { t35 } = tempos(baud);
  const tempoResposta = resposta
    ? t35 + PROCESSAMENTO_MS + (d.atrasoMs ?? 0) + duracao(resposta.length, baud)
    : null;
  let resultado: Troca['resultado'];
  if (p.endereco === 0) resultado = 'broadcast';
  else if (!resposta) resultado = 'sem-resposta';
  else if (tempoResposta! > timeoutMs) resultado = 'tarde';
  else resultado = resposta[1]! & 0x80 ? 'excecao' : 'ok';
  return {
    pedido,
    naLinha,
    quadros,
    atendimentos,
    resposta,
    tempoResposta,
    timeoutMs,
    resultado,
    estado,
  };
}

/** Register values of a normal response to 03 or 04. */
export function valoresDaResposta(r: readonly number[]): number[] {
  if (r[1] !== 3 && r[1] !== 4) return [];
  const n = r[2]! / 2;
  return Array.from({ length: n }, (_, i) => word(r, 3 + 2 * i));
}

export const ESCRAVO_C = `/* Chamada quando o timer de t3,5 estoura: acabou um quadro. */
void modbus_quadro_pronto(const uint8_t *q, uint16_t n) {
    if (n < 4u || quadro_incompleto) {
        return;                          /* pausa > t1,5: descarta */
    }
    if (q[0] != meu_endereco && q[0] != 0u) {
        return;                          /* não é para mim */
    }
    uint16_t crc = crc16(q, n - 2u);
    if (q[n - 2u] != (uint8_t)crc || q[n - 1u] != (uint8_t)(crc >> 8)) {
        diag.crc_errados++;
        return;                          /* CRC errado: silêncio */
    }
    uint16_t tam;
    uint8_t exc = executar(q, n, resposta, &tam);   /* 03, 04, 06, 16 */
    if (q[0] == 0u) {
        return;                          /* broadcast: nunca responde */
    }
    if (exc != 0u) {
        tam = montar_excecao(q[1], exc, resposta);  /* função | 0x80 */
    }
    rs485_enviar(resposta, tam);         /* DE em 1, envia, DE em 0 */
}`;

/** Line of ESCRAVO_C that decides each outcome (1-based). */
export const LINHA_DO_MOTIVO: Record<Motivo, number> = {
  incompleto: 4,
  'outro-endereco': 7,
  crc: 12,
  broadcast: 17,
  excecao: 20,
  resposta: 22,
};
