/**
 * Lesson 50.6: one EtherCAT cycle. A single frame leaves the master, passes
 * through every node (each one reads its outputs and writes its inputs on the
 * fly), turns around at the last node and comes back. Compared with asking
 * each device with its own request and response, as Modbus TCP does. Wire
 * times are exact for 100 Mbit/s Ethernet; the per-node delay and the device
 * response time are illustrative. Pure, tested.
 */

/** 100 Mbit/s: 8 bits × 10 ns. */
export const NS_POR_BYTE = 80;
/** Preamble + start delimiter (8) and inter-frame gap (12), bytes on the wire. */
export const EXTRA_NA_LINHA = 20;
/** Smallest Ethernet frame (header to FCS), bytes. */
export const QUADRO_MINIMO = 64;
/** Ethernet header 14 + FCS 4. */
export const ETHERNET = 18;
/** EtherCAT header 2 + datagram header 10 + working counter 2. */
export const ETHERCAT = 14;
/** Illustrative delay a node adds, going and coming back, ns. */
export const ATRASO_NO_NS = 1000;
/** Cable between nodes, m, at 5 ns/m. */
export const METROS_ENTRE_NOS = 10;
/** Illustrative time a device takes to answer a TCP request, µs. */
export const RESPOSTA_TCP_US = 200;

export interface NoEcat {
  nome: string;
  saidas: number;
  entradas: number;
}

export function nos(n: number, bytes = 4): NoEcat[] {
  const tipos = ['Servo', 'Entradas digitais', 'Saídas digitais', 'Entradas analógicas'];
  return Array.from({ length: n }, (_, i) => ({
    nome: `${tipos[i % tipos.length]} ${i + 1}`,
    saidas: bytes,
    entradas: bytes,
  }));
}

/** Bytes of the frame on the wire (one LRW datagram with everybody's data). */
export function bytesDoQuadro(lista: readonly NoEcat[]): number {
  const dados = lista.reduce((a, x) => a + x.saidas + x.entradas, 0);
  return Math.max(QUADRO_MINIMO, ETHERNET + ETHERCAT + dados) + EXTRA_NA_LINHA;
}

/** EtherCAT cycle, µs: frame on the wire + node delays + cable. */
export function cicloEthercat(lista: readonly NoEcat[]): number {
  const linha = bytesDoQuadro(lista) * NS_POR_BYTE;
  const nosNs = lista.length * ATRASO_NO_NS;
  const cabo = 2 * lista.length * METROS_ENTRE_NOS * 5;
  return (linha + nosNs + cabo) / 1000;
}

/** Each device asked by its own request and response (switched Ethernet), µs. */
export function cicloPorAparelho(lista: readonly NoEcat[]): number {
  const minimo = (QUADRO_MINIMO + EXTRA_NA_LINHA) * NS_POR_BYTE;
  return (lista.length * (2 * minimo)) / 1000 + lista.length * RESPOSTA_TCP_US;
}

export interface Passo {
  /** Where the frame is: -1 master (leaving), 0..n-1 nodes, n master (back). */
  onde: number;
  volta: boolean;
  /** Node i has already exchanged its data. */
  trocou: boolean[];
  wkc: number;
  texto: string;
}

/**
 * The frame travelling, step by step. `desligado` is a node without power:
 * the node before it closes its port and sends the frame back early.
 */
export function percurso(lista: readonly NoEcat[], desligado?: number): Passo[] {
  const n = lista.length;
  const fim = desligado === undefined ? n : desligado;
  const passos: Passo[] = [];
  const trocou = Array(n).fill(false) as boolean[];
  let wkc = 0;
  passos.push({
    onde: -1,
    volta: false,
    trocou: [...trocou],
    wkc,
    texto: 'O mestre envia um quadro com as saídas de todos e espaço para as entradas.',
  });
  for (let i = 0; i < fim; i++) {
    trocou[i] = true;
    wkc += 3; // LRW: +1 read, +2 write
    passos.push({
      onde: i,
      volta: false,
      trocou: [...trocou],
      wkc,
      texto: `${lista[i]!.nome}: lê as próprias saídas e escreve as entradas no quadro enquanto ele passa. WKC + 3.`,
    });
  }
  const ultimo = fim - 1;
  passos.push({
    onde: ultimo,
    volta: true,
    trocou: [...trocou],
    wkc,
    texto:
      desligado === undefined
        ? `${lista[ultimo]!.nome}: é o último, a porta de saída está livre e o quadro volta pelo outro par do cabo.`
        : `${lista[ultimo]!.nome}: não há link na porta seguinte, então a porta fecha sozinha e o quadro volta daqui.`,
  });
  const esperado = 3 * n;
  passos.push({
    onde: n,
    volta: true,
    trocou: [...trocou],
    wkc,
    texto:
      wkc === esperado
        ? `O quadro volta ao mestre com WKC = ${wkc}, o esperado (3 × ${n}). Todas as entradas chegaram no mesmo ciclo.`
        : `O quadro volta com WKC = ${wkc}, mas o esperado era ${esperado}. O mestre sabe que parte dos nós não trocou dados e não usa essas entradas.`,
  });
  return passos;
}
