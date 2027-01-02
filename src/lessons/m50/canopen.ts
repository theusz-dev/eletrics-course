/**
 * Lesson 50.5: a CANopen node (a generic temperature module, node id 5) from
 * power-up to operational. NMT states and commands, boot-up and heartbeat,
 * expedited SDO read and write with abort codes, and the TPDO that only flows
 * in Operational. COB-IDs, command bytes and abort codes follow CiA 301;
 * object 0x6000 and its contents are made up for the course. Pure, tested.
 */

export type EstadoNmt = 'inicializando' | 'pre-operacional' | 'operacional' | 'parado';

export const NOME_ESTADO: Record<EstadoNmt, string> = {
  inicializando: 'Inicializando',
  'pre-operacional': 'Pré-operacional',
  operacional: 'Operacional',
  parado: 'Parado',
};

/** State byte in the heartbeat message. */
export const BYTE_ESTADO: Record<EstadoNmt, number> = {
  inicializando: 0x00,
  'pre-operacional': 0x7f,
  operacional: 0x05,
  parado: 0x04,
};

export const NMT = {
  iniciar: 0x01,
  parar: 0x02,
  preOperacional: 0x80,
  resetarNo: 0x81,
  resetarComunicacao: 0x82,
} as const;

export const COB = {
  nmt: 0x000,
  emergencia: 0x080,
  tpdo1: 0x180,
  rpdo1: 0x200,
  sdoResposta: 0x580,
  sdoPedido: 0x600,
  heartbeat: 0x700,
} as const;

export const ABORTOS: Record<number, string> = {
  0x06010002: 'tentativa de escrever num objeto só de leitura',
  0x06020000: 'o objeto não existe no dicionário',
  0x06090030: 'valor fora da faixa do parâmetro',
  0x08000022: 'não é possível alterar neste estado',
};

export interface Objeto {
  indice: number;
  sub: number;
  nome: string;
  /** Size in bytes. */
  tamanho: 1 | 2 | 4;
  acesso: 'ro' | 'rw';
  valor: number;
  min?: number;
  max?: number;
  /** Writable only in Pre-operational (communication parameters). */
  soPreOp?: boolean;
}

export function dicionarioNovo(): Objeto[] {
  return [
    {
      indice: 0x1000,
      sub: 0,
      nome: 'Tipo do aparelho',
      tamanho: 4,
      acesso: 'ro',
      valor: 0x00020191,
    },
    { indice: 0x1001, sub: 0, nome: 'Registro de erros', tamanho: 1, acesso: 'ro', valor: 0 },
    {
      indice: 0x1017,
      sub: 0,
      nome: 'Período do heartbeat (ms)',
      tamanho: 2,
      acesso: 'rw',
      valor: 0,
      max: 60000,
    },
    {
      indice: 0x1018,
      sub: 1,
      nome: 'Identificação: fabricante',
      tamanho: 4,
      acesso: 'ro',
      valor: 0x000000ab,
    },
    {
      indice: 0x1800,
      sub: 5,
      nome: 'TPDO1: envio a cada (ms)',
      tamanho: 2,
      acesso: 'rw',
      valor: 0,
      max: 60000,
      soPreOp: true,
    },
    { indice: 0x6000, sub: 1, nome: 'Temperatura (0,1 °C)', tamanho: 2, acesso: 'ro', valor: 235 },
    {
      indice: 0x6001,
      sub: 1,
      nome: 'Alarme alto (0,1 °C)',
      tamanho: 2,
      acesso: 'rw',
      valor: 800,
      max: 1500,
    },
  ];
}

export interface QuadroCan {
  id: number;
  dados: number[];
  /** Who sent it. */
  de: 'mestre' | 'no';
  texto: string;
}

export interface No {
  id: number;
  estado: EstadoNmt;
  od: Objeto[];
}

export const ID_DO_NO = 5;

export function noNovo(): No {
  return { id: ID_DO_NO, estado: 'inicializando', od: dicionarioNovo() };
}

const le = (v: number, n: number) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 0xff);
const fromLe = (b: readonly number[]) => b.reduce((a, x, i) => a + x * 2 ** (8 * i), 0);
const hx = (v: number, d: number) => '0x' + v.toString(16).toUpperCase().padStart(d, '0');

/** Power-up: the node initializes itself and announces it is alive. */
export function ligar(n: No): { no: No; quadros: QuadroCan[] } {
  const no: No = { ...n, estado: 'pre-operacional', od: dicionarioNovo() };
  return {
    no,
    quadros: [
      {
        id: COB.heartbeat + n.id,
        dados: [0x00],
        de: 'no',
        texto: 'Boot-up: "acabei de ligar". Entro em pré-operacional.',
      },
    ],
  };
}

export function comandoNmt(n: No, cmd: number, alvo = n.id): { no: No; quadros: QuadroCan[] } {
  const pedido: QuadroCan = {
    id: COB.nmt,
    dados: [cmd, alvo],
    de: 'mestre',
    texto: `NMT ${hx(cmd, 2)} para o nó ${alvo === 0 ? 'todos' : alvo}`,
  };
  if (alvo !== 0 && alvo !== n.id) return { no: n, quadros: [pedido] };
  if (n.estado === 'inicializando') return { no: n, quadros: [pedido] };
  if (cmd === NMT.resetarNo || cmd === NMT.resetarComunicacao) {
    const r = ligar(n);
    const no = cmd === NMT.resetarComunicacao ? { ...r.no, od: n.od } : r.no;
    return { no, quadros: [pedido, ...r.quadros] };
  }
  const estado: EstadoNmt =
    cmd === NMT.iniciar ? 'operacional' : cmd === NMT.parar ? 'parado' : 'pre-operacional';
  return { no: { ...n, estado }, quadros: [pedido] };
}

/** Expedited SDO upload (read). */
export function lerSdo(n: No, indice: number, sub: number): { no: No; quadros: QuadroCan[] } {
  const pedido: QuadroCan = {
    id: COB.sdoPedido + n.id,
    dados: [0x40, indice & 0xff, indice >> 8, sub, 0, 0, 0, 0],
    de: 'mestre',
    texto: `SDO: ler ${hx(indice, 4)}:${sub}`,
  };
  if (n.estado === 'parado' || n.estado === 'inicializando') return { no: n, quadros: [pedido] };
  const o = n.od.find((x) => x.indice === indice && x.sub === sub);
  if (!o) return { no: n, quadros: [pedido, abortar(n, indice, sub, 0x06020000)] };
  const cmd = { 1: 0x4f, 2: 0x4b, 4: 0x43 }[o.tamanho];
  return {
    no: n,
    quadros: [
      pedido,
      {
        id: COB.sdoResposta + n.id,
        dados: [
          cmd,
          indice & 0xff,
          indice >> 8,
          sub,
          ...le(o.valor, o.tamanho),
          ...Array(4 - o.tamanho).fill(0),
        ],
        de: 'no',
        texto: `${o.nome} = ${o.valor}`,
      },
    ],
  };
}

/** Expedited SDO download (write). */
export function escreverSdo(
  n: No,
  indice: number,
  sub: number,
  valor: number,
  tamanho: 1 | 2 | 4 = 2,
): { no: No; quadros: QuadroCan[] } {
  const cmd = { 1: 0x2f, 2: 0x2b, 4: 0x23 }[tamanho];
  const pedido: QuadroCan = {
    id: COB.sdoPedido + n.id,
    dados: [
      cmd,
      indice & 0xff,
      indice >> 8,
      sub,
      ...le(valor, tamanho),
      ...Array(4 - tamanho).fill(0),
    ],
    de: 'mestre',
    texto: `SDO: escrever ${valor} em ${hx(indice, 4)}:${sub}`,
  };
  if (n.estado === 'parado' || n.estado === 'inicializando') return { no: n, quadros: [pedido] };
  const o = n.od.find((x) => x.indice === indice && x.sub === sub);
  if (!o) return { no: n, quadros: [pedido, abortar(n, indice, sub, 0x06020000)] };
  if (o.acesso === 'ro') return { no: n, quadros: [pedido, abortar(n, indice, sub, 0x06010002)] };
  if (valor < (o.min ?? 0) || valor > (o.max ?? Infinity))
    return { no: n, quadros: [pedido, abortar(n, indice, sub, 0x06090030)] };
  if (o.soPreOp && n.estado !== 'pre-operacional')
    return { no: n, quadros: [pedido, abortar(n, indice, sub, 0x08000022)] };
  const od = n.od.map((x) => (x === o ? { ...x, valor } : x));
  return {
    no: { ...n, od },
    quadros: [
      pedido,
      {
        id: COB.sdoResposta + n.id,
        dados: [0x60, indice & 0xff, indice >> 8, sub, 0, 0, 0, 0],
        de: 'no',
        texto: 'Escrita confirmada',
      },
    ],
  };
}

function abortar(n: No, indice: number, sub: number, codigo: number): QuadroCan {
  return {
    id: COB.sdoResposta + n.id,
    dados: [0x80, indice & 0xff, indice >> 8, sub, ...le(codigo, 4)],
    de: 'no',
    texto: `Abort ${hx(codigo, 8)}: ${ABORTOS[codigo]}`,
  };
}

export const valorDe = (n: No, indice: number, sub: number) =>
  n.od.find((x) => x.indice === indice && x.sub === sub)?.valor ?? 0;

/**
 * What the node sends by itself during `ms` milliseconds: heartbeat (if its
 * period is set) in every state but Initializing, and the TPDO with the
 * temperature only in Operational.
 */
export function passarTempo(n: No, ms: number): QuadroCan[] {
  if (n.estado === 'inicializando') return [];
  const out: QuadroCan[] = [];
  const hb = valorDe(n, 0x1017, 0);
  const pdo = valorDe(n, 0x1800, 5);
  const temp = valorDe(n, 0x6000, 1);
  for (let t = 1; t <= ms; t++) {
    if (n.estado === 'operacional' && pdo > 0 && t % pdo === 0)
      out.push({
        id: COB.tpdo1 + n.id,
        dados: le(temp, 2),
        de: 'no',
        texto: `TPDO1: temperatura = ${(temp / 10).toFixed(1).replace('.', ',')} °C`,
      });
    if (hb > 0 && t % hb === 0)
      out.push({
        id: COB.heartbeat + n.id,
        dados: [BYTE_ESTADO[n.estado]],
        de: 'no',
        texto: `Heartbeat: ${NOME_ESTADO[n.estado].toLowerCase()}`,
      });
  }
  return out;
}

export const lerLe = fromLe;

/** J1939: split a 29-bit identifier into priority, PGN and source address. */
export function j1939(id: number): { prioridade: number; pgn: number; origem: number } {
  const prioridade = (id >>> 26) & 0x7;
  const pf = (id >>> 16) & 0xff;
  const ps = (id >>> 8) & 0xff;
  const dp = (id >>> 24) & 0x3;
  // PDU1 (PF < 240): PS is a destination address, not part of the PGN.
  const pgn = (dp << 16) | (pf << 8) | (pf >= 240 ? ps : 0);
  return { prioridade, pgn, origem: id & 0xff };
}

/** Engine speed (SPN 190) from bytes 4 and 5 of EEC1, 0,125 rpm per bit. */
export const rotacaoEec1 = (dados: readonly number[]) => (dados[3]! + 256 * dados[4]!) * 0.125;
