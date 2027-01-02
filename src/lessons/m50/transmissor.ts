/**
 * Lesson 50.8: the PLC of module 29 reads the workshop transmitter over
 * Modbus RTU. Seven transmitters from colleagues, each with one classic
 * firmware bug; the reference behaviour comes from `escravo.ts`. The student
 * sends the PLC's requests, reads the bytes on the analyzer and the PLC's
 * interpretation, and picks the diagnosis. Pure, tested.
 */
import {
  atender,
  crcConfere,
  EXCECOES,
  hexBytes,
  inputRegs,
  montarPedido,
  transmissorNovo,
  withCrc,
  type Pedido,
  type Transmissor,
} from './escravo';

export type Defeito =
  | 'nenhum'
  | 'menos-um'
  | 'palavras'
  | 'crc-invertido'
  | 'de-cedo'
  | 'broadcast'
  | 'flash-lenta'
  | 'escala';

export type Operacao = 'temperatura' | 'horas' | 'calibrar' | 'broadcast';

export const OPERACOES: { id: Operacao; label: string; pedido: Pedido }[] = [
  {
    id: 'temperatura',
    label: 'Ler a temperatura (04, reg. 0)',
    pedido: { endereco: 1, funcao: 4, registrador: 0, quantidade: 1 },
  },
  {
    id: 'horas',
    label: 'Ler as horas de operação (04, reg. 2 e 3)',
    pedido: { endereco: 1, funcao: 4, registrador: 2, quantidade: 2 },
  },
  {
    id: 'calibrar',
    label: 'Gravar ajuste de +0,50 °C (06, reg. 2)',
    pedido: { endereco: 1, funcao: 6, registrador: 2, valor: 50 },
  },
  {
    id: 'broadcast',
    label: 'Broadcast: filtro de 2,0 s em todos (06, end. 0)',
    pedido: { endereco: 0, funcao: 6, registrador: 3, valor: 20 },
  },
];

/** PLC settings. */
export const TIMEOUT_CLP_MS = 100;
export const TENTATIVAS_CLP = 1;
/** Time the flash write takes in the buggy firmware, ms. */
export const FLASH_MS = 150;

export interface Leitura {
  linhas: { tipo: 'tx' | 'rx' | 'clp' | 'erro'; texto: string }[];
  estado: Transmissor;
}

const s16 = (v: number) => (v >= 32768 ? v - 65536 : v);
const br = (v: number, casas = 2) => v.toFixed(casas).replace('.', ',');

/** The transmitter answers one request with the given bug. Returns the bytes on the line. */
function responder(
  d: Defeito,
  pedido: readonly number[],
  t: Transmissor,
): { bytes: number[] | null; estado: Transmissor; atrasoMs: number } {
  let q = [...pedido];
  let estado = t;
  if (d === 'menos-um' && (q[1] === 4 || q[1] === 3 || q[1] === 6)) {
    // "The manual says 30001, so subtract 1": register 0 becomes −1.
    const reg = ((q[2]! << 8) | q[3]!) - 1;
    if (reg < 0) {
      return { bytes: withCrc([q[0]!, q[1]! | 0x80, 2]), estado, atrasoMs: 1 };
    }
    q = withCrc([q[0]!, q[1]!, reg >> 8, reg & 0xff, q[4]!, q[5]!]);
  }
  const a = atender(q, estado);
  estado = a.estado;
  let bytes = a.resposta ? [...a.resposta] : null;
  if (d === 'broadcast' && pedido[0] === 0 && !bytes) {
    // Answers a broadcast as if it were its own address.
    const r = atender(withCrc([t.endereco, ...q.slice(1, -2)]), t);
    bytes = r.resposta;
    estado = r.estado;
  }
  if (!bytes) return { bytes: null, estado, atrasoMs: 0 };
  if (d === 'escala' && bytes[1] === 4 && pedido[3] === 0) {
    // Temperature exposed in 0,1 °C while the manual says 0,01 °C.
    const regs = inputRegs(estado);
    const v = Math.round(s16(regs[0]!) / 10) & 0xffff;
    bytes = withCrc([bytes[0]!, 4, 2, v >> 8, v & 0xff]);
  }
  if (d === 'palavras' && bytes[1] === 4 && bytes[2] === 4 && pedido[3] === 2) {
    // uint32 sent low word first, the manual says high word first.
    bytes = withCrc([bytes[0]!, 4, 4, bytes[5]!, bytes[6]!, bytes[3]!, bytes[4]!]);
  }
  if (d === 'crc-invertido') {
    const n = bytes.length;
    [bytes[n - 2], bytes[n - 1]] = [bytes[n - 1]!, bytes[n - 2]!];
  }
  if (d === 'de-cedo') {
    // DE released when the last byte entered the shift register: it never leaves.
    bytes = bytes.slice(0, -1);
  }
  const atrasoMs = d === 'flash-lenta' && pedido[1] === 6 ? FLASH_MS : 2;
  return { bytes, estado, atrasoMs };
}

/** The PLC runs one operation against a transmitter with the given bug. */
export function executarOperacao(d: Defeito, op: Operacao, t: Transmissor): Leitura {
  const o = OPERACOES.find((x) => x.id === op)!;
  const pedido = montarPedido(o.pedido);
  const linhas: Leitura['linhas'] = [];
  let estado = t;
  for (let tentativa = 0; tentativa <= TENTATIVAS_CLP; tentativa++) {
    linhas.push({
      tipo: 'tx',
      texto: `CLP → ${hexBytes(pedido)}${tentativa ? '   (repetição)' : ''}`,
    });
    const r = responder(d, pedido, estado);
    estado = r.estado;
    if (o.pedido.endereco === 0) {
      if (r.bytes) {
        linhas.push({ tipo: 'rx', texto: `TT → ${hexBytes(r.bytes)}` });
        linhas.push({
          tipo: 'erro',
          texto:
            'Resposta a um broadcast! Com vários transmissores na linha, todos falariam juntos.',
        });
      } else {
        linhas.push({
          tipo: 'clp',
          texto: 'Broadcast enviado; ninguém responde, como manda a norma.',
        });
      }
      return { linhas, estado };
    }
    if (!r.bytes) {
      linhas.push({ tipo: 'erro', texto: `Sem resposta em ${TIMEOUT_CLP_MS} ms.` });
      continue;
    }
    if (r.atrasoMs > TIMEOUT_CLP_MS) {
      linhas.push({ tipo: 'erro', texto: `Sem resposta em ${TIMEOUT_CLP_MS} ms.` });
      linhas.push({
        tipo: 'rx',
        texto: `TT → ${hexBytes(r.bytes)}   (chegou ${r.atrasoMs} ms depois do pedido: tarde)`,
      });
      continue;
    }
    linhas.push({ tipo: 'rx', texto: `TT → ${hexBytes(r.bytes)}` });
    if (!crcConfere(r.bytes)) {
      linhas.push({
        tipo: 'erro',
        texto: `CRC da resposta não confere (${r.bytes.length} bytes recebidos).`,
      });
      continue;
    }
    const b = r.bytes;
    if (b[1]! & 0x80) {
      linhas.push({ tipo: 'erro', texto: `Exceção ${b[2]}: ${EXCECOES[b[2]!] ?? 'recusado'}.` });
      return { linhas, estado };
    }
    if (op === 'temperatura') {
      const v = s16((b[3]! << 8) | b[4]!);
      linhas.push({ tipo: 'clp', texto: `Temperatura = ${br(v / 100)} °C` });
    } else if (op === 'horas') {
      const hi = (b[3]! << 8) | b[4]!;
      const lo = (b[5]! << 8) | b[6]!;
      linhas.push({
        tipo: 'clp',
        texto: `Horas de operação = ${(hi * 65536 + lo).toLocaleString('pt-BR')} h`,
      });
    } else {
      linhas.push({ tipo: 'clp', texto: 'Escrita confirmada.' });
    }
    return { linhas, estado };
  }
  linhas.push({ tipo: 'erro', texto: 'CLP: falha de comunicação com o transmissor 1.' });
  if (op === 'calibrar') {
    const aj = s16(((estado.holding[2] ?? 0) + 65536) % 65536);
    linhas.push({
      tipo: 'clp',
      texto: `(No transmissor, o ajuste agora vale ${br(aj / 100)} °C.)`,
    });
  }
  return { linhas, estado };
}

export interface Opcao {
  texto: string;
  certo?: boolean;
  porque: string;
}

export interface Caso {
  placa: number;
  defeito: Defeito;
  queixa: string;
  /** The right answer first; the widget shuffles. */
  opcoes: [Opcao, Opcao, Opcao];
}

export const CASOS: Caso[] = [
  {
    placa: 1,
    defeito: 'menos-um',
    queixa:
      'O CLP recebe exceção ao ler a temperatura, e as horas de operação vêm com um número estranho.',
    opcoes: [
      {
        texto:
          'O firmware subtrai 1 do endereço do registrador, como se a mensagem usasse a numeração 30001',
        certo: true,
        porque:
          'Na mensagem, o registrador 0 é o primeiro. 30001 é só a forma de escrever nos manuais. Com o −1, o 0 vira −1 (exceção 2) e o 2 vira 1 (lê o estado e a palavra alta).',
      },
      {
        texto: 'O CRC está errado',
        porque:
          'Com CRC errado o transmissor ficaria quieto ou o CLP acusaria erro de CRC; aqui chega uma exceção bem formada.',
      },
      {
        texto: 'O registrador de temperatura não existe no mapa',
        porque:
          'Ele existe na documentação, e a versão de referência o lê. O firmware é que procura no lugar errado.',
      },
    ],
  },
  {
    placa: 2,
    defeito: 'palavras',
    queixa:
      'A temperatura está certa, mas as horas de operação aparecem na casa das centenas de milhões.',
    opcoes: [
      {
        texto: 'O uint32 vai com a palavra baixa primeiro, e o manual diz palavra alta primeiro',
        certo: true,
        porque:
          'O Modbus só define a ordem dos bytes dentro de um registrador. A ordem das palavras de um valor de 32 bits é decisão do fabricante, e precisa bater com o manual.',
      },
      {
        texto: 'Os bytes de cada registrador estão invertidos',
        porque:
          'Aí a temperatura também sairia errada. Repare que os pares de bytes estão certos; trocou a ordem dos pares.',
      },
      {
        texto: 'O contador de horas estourou',
        porque:
          'Um uint32 só estoura depois de 4 bilhões de horas. Compare os bytes com os da versão de referência.',
      },
    ],
  },
  {
    placa: 3,
    defeito: 'crc-invertido',
    queixa:
      'Nenhuma leitura funciona: o CLP acusa erro de CRC em todas, mas a resposta tem o tamanho certo.',
    opcoes: [
      {
        texto: 'O CRC vai com o byte alto primeiro; no Modbus RTU o byte baixo vai primeiro',
        certo: true,
        porque:
          'Os dados são big-endian, mas o CRC vai little-endian: é uma das pegadinhas mais comuns. Compare os dois últimos bytes com os da referência.',
      },
      {
        texto: 'O DE do transceptor desliga antes do fim',
        porque: 'Nesse caso faltaria um byte. Aqui chegam os 7 bytes esperados.',
      },
      {
        texto: 'Ruído na linha',
        porque:
          'Ruído erra de vez em quando e em bytes diferentes. Aqui erra sempre, e do mesmo jeito.',
      },
    ],
  },
  {
    placa: 4,
    defeito: 'de-cedo',
    queixa:
      'O CLP acusa erro de CRC em todas as respostas. No analisador, sempre falta alguma coisa no fim.',
    opcoes: [
      {
        texto:
          'O firmware desliga o DE quando o último byte entra no registrador de envio, e não quando ele termina de sair',
        certo: true,
        porque:
          'O aviso "registrador vazio" (TXE) chega um byte antes do fim. É preciso esperar o "transmissão completa" (TC) para soltar a linha. O último byte do CRC é cortado.',
      },
      {
        texto: 'O CRC vai com os bytes invertidos',
        porque: 'Nesse caso chegariam todos os bytes. Aqui a resposta tem um byte a menos.',
      },
      {
        texto: 'O t3,5 do transmissor está curto demais',
        porque:
          'O t3,5 afeta a recepção do pedido. O pedido foi entendido: a resposta começa certa.',
      },
    ],
  },
  {
    placa: 5,
    defeito: 'broadcast',
    queixa:
      'Com um transmissor na linha, tudo funciona. Com três, o broadcast do filtro embaralha a linha.',
    opcoes: [
      {
        texto: 'O firmware responde ao endereço 0, que é broadcast e nunca tem resposta',
        certo: true,
        porque:
          'Todos recebem o broadcast ao mesmo tempo; se todos respondem, falam juntos e as respostas colidem. O endereço 0 executa e fica quieto.',
      },
      {
        texto: 'Dois transmissores com o mesmo endereço',
        porque: 'Isso embaralharia as leituras comuns também. O problema só aparece no broadcast.',
      },
      {
        texto: 'Falta terminação na linha',
        porque: 'Terminação afetaria todas as mensagens, não só o broadcast.',
      },
    ],
  },
  {
    placa: 6,
    defeito: 'flash-lenta',
    queixa:
      'Gravar o ajuste de calibração dá falha de comunicação no CLP, mas o valor muda mesmo assim.',
    opcoes: [
      {
        texto:
          'O firmware grava na flash antes de responder, e a gravação demora mais que o tempo limite do CLP',
        certo: true,
        porque:
          'Responda logo (o valor já está na RAM) e grave na flash depois, fora do caminho da resposta. Ou documente um tempo limite maior para escritas.',
      },
      {
        texto: 'O transmissor não aceita a função 06',
        porque: 'Ele responderia com a exceção 1, e o valor não mudaria.',
      },
      {
        texto: 'O valor está fora da faixa',
        porque: 'Fora da faixa dá exceção 3 na hora, sem mudar o valor.',
      },
    ],
  },
  {
    placa: 7,
    defeito: 'escala',
    queixa: 'A temperatura da sala aparece como 2,31 °C no CLP.',
    opcoes: [
      {
        texto: 'O firmware manda a temperatura em décimos de grau, e o manual diz centésimos',
        certo: true,
        porque:
          '231 em décimos é 23,1 °C; o CLP, seguindo o manual, divide por 100. O firmware tem que seguir o mapa publicado, ou o mapa tem que mudar junto, com nova versão.',
      },
      {
        texto: 'O sensor está descalibrado',
        porque: 'Um erro de calibração deslocaria alguns décimos, não dividiria por 10.',
      },
      {
        texto: 'O valor negativo foi lido sem sinal',
        porque: 'Sem sinal, um valor negativo apareceria perto de 655 °C.',
      },
    ],
  },
];

export { transmissorNovo };
