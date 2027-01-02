/**
 * Lesson 50.4: a Modbus RTU master polling four servers, inside a gateway that
 * also answers Modbus TCP. Models the time budget of a polling cycle (frame
 * times, response delay, timeouts, retries), what a dead or slow server does
 * to the cycle, and the MBAP header of Modbus TCP. Pure, tested.
 */
import { duracao, tempos, hexBytes } from './escravo';

export type EstadoEscravo = 'ok' | 'desligado' | 'lento';

export interface Escravo {
  endereco: number;
  nome: string;
  estado: EstadoEscravo;
  /** Registers read each cycle (function 03). */
  registradores: number;
}

export const ESCRAVOS_PADRAO: Escravo[] = [
  { endereco: 1, nome: 'Transmissor de temperatura', estado: 'ok', registradores: 2 },
  { endereco: 2, nome: 'Medidor de energia', estado: 'ok', registradores: 10 },
  { endereco: 3, nome: 'Inversor da bomba', estado: 'ok', registradores: 4 },
  { endereco: 4, nome: 'Remota de entradas', estado: 'ok', registradores: 1 },
];

/** Typical time a healthy server takes to start answering, ms. */
export const RESPOSTA_OK_MS = 3;
/** A slow server (writes to flash, busy with something else), ms. */
export const RESPOSTA_LENTA_MS = 80;
/** Consecutive failures before the master marks a server offline. */
export const FALHAS_PARA_OFFLINE = 3;
/** An offline server is tried again once every this many cycles. */
export const REVISITA_A_CADA = 10;

export interface Config {
  baud: number;
  timeoutMs: number;
  tentativas: number;
  /** Skip offline servers and try them again now and then. */
  pularOffline: boolean;
  escravos: Escravo[];
}

export type Desfecho = 'ok' | 'timeout' | 'colisao' | 'pulado';

export interface Transacao {
  endereco: number;
  tentativa: number;
  inicio: number;
  fim: number;
  desfecho: Desfecho;
}

export interface Ciclo {
  inicio: number;
  fim: number;
  transacoes: Transacao[];
}

export interface Resultado {
  ciclos: Ciclo[];
  /** Mean and worst cycle time, ms. */
  cicloMedio: number;
  cicloMax: number;
  /** Worst age of each server's data (time between good reads), ms; null = never read. */
  idadeMax: Record<number, number | null>;
  offline: Record<number, boolean>;
  timeouts: number;
  colisoes: number;
}

const bytesResposta = (regs: number) => 5 + 2 * regs;
const BYTES_PEDIDO = 8;

/** Simulates `n` polling cycles. */
export function varrer(c: Config, n = 30): Resultado {
  const { t35 } = tempos(c.baud);
  let t = 0;
  const ciclos: Ciclo[] = [];
  const falhas: Record<number, number> = {};
  const ultimoOk: Record<number, number | null> = {};
  const idadeMax: Record<number, number | null> = {};
  const offline: Record<number, boolean> = {};
  for (const e of c.escravos) {
    falhas[e.endereco] = 0;
    ultimoOk[e.endereco] = null;
    idadeMax[e.endereco] = null;
    offline[e.endereco] = false;
  }
  /** A late answer still on the line until this time. */
  let linhaOcupadaAte = 0;
  let timeouts = 0;
  let colisoes = 0;

  for (let k = 0; k < n; k++) {
    const ciclo: Ciclo = { inicio: t, fim: t, transacoes: [] };
    for (const e of c.escravos) {
      if (c.pularOffline && offline[e.endereco] && k % REVISITA_A_CADA !== 0) {
        ciclo.transacoes.push({
          endereco: e.endereco,
          tentativa: 0,
          inicio: t,
          fim: t,
          desfecho: 'pulado',
        });
        continue;
      }
      for (let tentativa = 0; tentativa <= c.tentativas; tentativa++) {
        const inicio = t;
        const fimPedido = t + duracao(BYTES_PEDIDO, c.baud);
        let desfecho: Desfecho;
        let fim: number;
        if (inicio < linhaOcupadaAte) {
          // The previous server's late answer is still arriving: garbage.
          desfecho = 'colisao';
          fim = fimPedido + c.timeoutMs;
          colisoes++;
        } else if (e.estado === 'desligado') {
          desfecho = 'timeout';
          fim = fimPedido + c.timeoutMs;
        } else {
          const atraso = e.estado === 'lento' ? RESPOSTA_LENTA_MS : RESPOSTA_OK_MS;
          const fimResposta = fimPedido + atraso + duracao(bytesResposta(e.registradores), c.baud);
          if (fimResposta - fimPedido <= c.timeoutMs) {
            desfecho = 'ok';
            fim = fimResposta;
          } else {
            desfecho = 'timeout';
            fim = fimPedido + c.timeoutMs;
            linhaOcupadaAte = fimResposta;
          }
        }
        if (desfecho !== 'ok') timeouts++;
        t = fim + t35;
        ciclo.transacoes.push({ endereco: e.endereco, tentativa, inicio, fim, desfecho });
        if (desfecho === 'ok') {
          const antes = ultimoOk[e.endereco];
          if (antes !== null && antes !== undefined && k >= REVISITA_A_CADA) {
            const idade = fim - antes;
            idadeMax[e.endereco] = Math.max(idadeMax[e.endereco] ?? 0, idade);
          }
          ultimoOk[e.endereco] = fim;
          falhas[e.endereco] = 0;
          offline[e.endereco] = false;
          break;
        }
      }
      const ultima = ciclo.transacoes[ciclo.transacoes.length - 1]!;
      if (ultima.desfecho !== 'ok') {
        falhas[e.endereco] = falhas[e.endereco]! + 1;
        if (falhas[e.endereco]! >= FALHAS_PARA_OFFLINE) offline[e.endereco] = true;
      }
    }
    ciclo.fim = t;
    ciclos.push(ciclo);
  }
  // Skip the first cycles (warm-up) in the statistics.
  const medidos = ciclos.slice(REVISITA_A_CADA);
  const durs = medidos.map((x) => x.fim - x.inicio);
  return {
    ciclos,
    cicloMedio: durs.reduce((a, b) => a + b, 0) / durs.length,
    cicloMax: Math.max(...durs),
    idadeMax,
    offline,
    timeouts,
    colisoes,
  };
}

/** Time of one good transaction, ms: request, answer delay, response, t3.5. */
export function tempoTransacao(baud: number, regs: number, atraso = RESPOSTA_OK_MS): number {
  return (
    duracao(BYTES_PEDIDO, baud) + atraso + duracao(bytesResposta(regs), baud) + tempos(baud).t35
  );
}

// --- Modbus TCP --------------------------------------------------------------------

/** MBAP header + PDU. Length counts the unit id and the PDU. */
export function quadroTcp(transacao: number, unidade: number, pdu: readonly number[]): number[] {
  const len = pdu.length + 1;
  return [transacao >> 8, transacao & 0xff, 0, 0, len >> 8, len & 0xff, unidade, ...pdu];
}

export const EXCECAO_GATEWAY_CAMINHO = 0x0a;
export const EXCECAO_GATEWAY_SEM_RESPOSTA = 0x0b;

export type ModoGateway = 'passagem' | 'cache';

export interface RespostaGateway {
  pergunta: number[];
  resposta: number[];
  /** How long the TCP client waited, ms. */
  esperaMs: number;
  texto: string;
}

/**
 * A SCADA asks the gateway, over TCP, for the registers of unit `u`. In
 * pass-through mode the gateway asks the RTU server right away; in cache mode
 * it answers from the table filled by the polling loop.
 */
export function perguntarGateway(
  u: number,
  modo: ModoGateway,
  c: Config,
  r: Resultado,
  transacao = 1,
): RespostaGateway {
  const e = c.escravos.find((x) => x.endereco === u);
  const regs = e?.registradores ?? 1;
  const pdu = [3, 0, 0, 0, regs];
  const pergunta = quadroTcp(transacao, u, pdu);
  const exc = (code: number, espera: number, texto: string): RespostaGateway => ({
    pergunta,
    resposta: quadroTcp(transacao, u, [0x83, code]),
    esperaMs: espera,
    texto,
  });
  if (!e)
    return exc(
      EXCECAO_GATEWAY_CAMINHO,
      0,
      `Nenhum aparelho ${u} configurado no gateway: exceção 0A (caminho indisponível).`,
    );
  const dados = Array.from({ length: regs * 2 }, (_, i) => (u * 16 + i) & 0xff);
  const ok = (espera: number, texto: string): RespostaGateway => ({
    pergunta,
    resposta: quadroTcp(transacao, u, [3, regs * 2, ...dados]),
    esperaMs: espera,
    texto,
  });
  if (modo === 'passagem') {
    const espera = tempoTransacao(
      c.baud,
      regs,
      e.estado === 'lento' ? RESPOSTA_LENTA_MS : RESPOSTA_OK_MS,
    );
    const ruim =
      e.estado === 'desligado' ||
      (e.estado === 'lento' &&
        RESPOSTA_LENTA_MS + duracao(bytesResposta(regs), c.baud) > c.timeoutMs);
    if (ruim) {
      const w = (c.tentativas + 1) * (duracao(BYTES_PEDIDO, c.baud) + c.timeoutMs);
      return exc(
        EXCECAO_GATEWAY_SEM_RESPOSTA,
        w,
        `O aparelho ${u} não respondeu em ${c.tentativas + 1} tentativa(s): exceção 0B (aparelho não respondeu).`,
      );
    }
    return ok(
      espera,
      `O gateway perguntou ao aparelho ${u} pela linha RS-485 e repassou a resposta.`,
    );
  }
  if (r.offline[u] || r.idadeMax[u] === null)
    return exc(
      EXCECAO_GATEWAY_SEM_RESPOSTA,
      0.5,
      `A tabela marca o aparelho ${u} como sem comunicação: exceção 0B na hora, sem esperar.`,
    );
  return ok(
    0.5,
    `Resposta na hora, da tabela. O dado pode ter até ${Math.round(r.idadeMax[u]!)} ms.`,
  );
}

export { hexBytes };
