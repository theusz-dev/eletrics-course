/**
 * Lesson 49.6: an OTAA join and the first uplink and downlink of a class A
 * device, step by step across device, gateways, network server, join server
 * and application server. Each fault breaks the flow where it really breaks.
 */

export type No = 'dispositivo' | 'gateway' | 'rede' | 'join' | 'aplicacao';

export const NOS: { id: No; nome: string }[] = [
  { id: 'dispositivo', nome: 'Dispositivo' },
  { id: 'gateway', nome: 'Gateways' },
  { id: 'rede', nome: 'Servidor de rede' },
  { id: 'join', nome: 'Servidor de join' },
  { id: 'aplicacao', nome: 'Aplicação' },
];

export type Falha = 'nenhuma' | 'appkey' | 'regiao' | 'abp-contador' | 'longe';

export const FALHAS: { id: Falha; nome: string }[] = [
  { id: 'nenhuma', nome: 'Tudo certo' },
  { id: 'appkey', nome: 'AppKey digitada errada no firmware' },
  { id: 'regiao', nome: 'Firmware compilado para EU868' },
  { id: 'longe', nome: 'Sensor no fundo de um poço de concreto' },
  { id: 'abp-contador', nome: 'ABP: a placa reiniciou e o contador voltou a zero' },
];

export interface Passo {
  de: No;
  para: No;
  titulo: string;
  detalhe: string;
  estado: 'ok' | 'falha';
}

const JOIN_REQ: Passo = {
  de: 'dispositivo',
  para: 'gateway',
  titulo: 'Join-request pelo ar',
  detalhe:
    'O dispositivo manda DevEUI, JoinEUI e um DevNonce novo, sem criptografia, mas assinados com um MIC calculado com a AppKey. Sai em SF10 num canal da sub-banda 2 da AU915.',
  estado: 'ok',
};

const GW_FWD: Passo = {
  de: 'gateway',
  para: 'rede',
  titulo: 'Os gateways repassam',
  detalhe:
    'Dois gateways ouviram o mesmo pacote (RSSI −109 dBm e −121 dBm). Cada um manda a cópia pela internet, com a hora de chegada e o SNR. O gateway não entende o conteúdo: só repassa.',
  estado: 'ok',
};

const NS_JS: Passo = {
  de: 'rede',
  para: 'join',
  titulo: 'O servidor de rede escolhe uma cópia e pede o join',
  detalhe:
    'Descarta a cópia repetida, guarda qual gateway ouviu melhor e pergunta ao servidor de join se o dispositivo pode entrar.',
  estado: 'ok',
};

const JS_OK: Passo = {
  de: 'join',
  para: 'rede',
  titulo: 'O servidor de join confere e cria as chaves',
  detalhe:
    'Confere o MIC com a AppKey guardada para esse DevEUI e confere que o DevNonce é novo. Sorteia um JoinNonce, calcula as chaves de sessão (NwkSKey para a rede, AppSKey para a aplicação) e monta o Join-accept com um DevAddr.',
  estado: 'ok',
};

const ACCEPT: Passo = {
  de: 'rede',
  para: 'dispositivo',
  titulo: 'Join-accept na janela RX1, 5 s depois',
  detalhe:
    'Sai pelo gateway que ouviu melhor, exatamente 5 s depois do fim do Join-request. O dispositivo abriu o receptor nessa hora, calculou as mesmas chaves de sessão e agora tem DevAddr.',
  estado: 'ok',
};

const UPLINK: Passo = {
  de: 'dispositivo',
  para: 'rede',
  titulo: 'Primeiro uplink: FCnt = 0',
  detalhe:
    'Carga de 4 bytes (umidade e chuva) cifrada com a AppSKey, cabeçalho com DevAddr e FCnt, MIC com a NwkSKey. 17 bytes no ar ao todo.',
  estado: 'ok',
};

const NS_AS: Passo = {
  de: 'rede',
  para: 'aplicacao',
  titulo: 'A rede confere e entrega',
  detalhe:
    'O servidor de rede confere o MIC e se o FCnt é maior que o último, e manda a carga ainda cifrada. Só a aplicação, que tem a AppSKey, abre os 4 bytes.',
  estado: 'ok',
};

const DOWN: Passo = {
  de: 'aplicacao',
  para: 'dispositivo',
  titulo: 'Downlink na próxima janela RX1',
  detalhe:
    'A aplicação pede para mudar o intervalo para 30 min. Um dispositivo de classe A só escuta logo depois de transmitir, então o pedido espera o próximo uplink e desce 1 s depois dele.',
  estado: 'ok',
};

export function passos(f: Falha): Passo[] {
  switch (f) {
    case 'appkey':
      return [
        JOIN_REQ,
        GW_FWD,
        NS_JS,
        {
          ...JS_OK,
          titulo: 'MIC inválido: pedido ignorado',
          detalhe:
            'O MIC calculado com a AppKey do servidor não bate com o que veio. O servidor descarta em silêncio, sem Join-accept. O dispositivo espera as janelas de 5 s e 6 s, não recebe nada e tenta de novo, cada vez esperando mais.',
          estado: 'falha',
        },
      ];
    case 'regiao':
      return [
        {
          ...JOIN_REQ,
          titulo: 'Join-request em 868 MHz',
          detalhe:
            'O firmware transmite nas frequências europeias. Os gateways do Brasil escutam de 915 a 928 MHz: ninguém ouve. Além de não funcionar, transmitir fora da faixa autorizada é irregular.',
          estado: 'falha',
        },
      ];
    case 'longe':
      return [
        {
          ...JOIN_REQ,
          titulo: 'Join-request fraco demais',
          detalhe:
            'O sinal chega ao gateway mais próximo a −140 dBm, abaixo da sensibilidade de SF10 (−132 dBm). Nenhum gateway decodifica. A saída é antena fora do poço ou um gateway mais perto: subir o SF não é opção, porque na AU915 o join começa em SF10.',
          estado: 'falha',
        },
      ];
    case 'abp-contador':
      return [
        {
          ...UPLINK,
          titulo: 'Uplink ABP com FCnt = 0',
          detalhe:
            'Em ABP não há join: DevAddr e chaves foram gravados no firmware. A placa reiniciou e o contador, que estava só na RAM, voltou a zero.',
        },
        GW_FWD,
        {
          ...NS_AS,
          titulo: 'Contador repetido: descartado',
          detalhe:
            'O servidor de rede já viu FCnt até 4.812 com essa chave. Um FCnt menor pode ser alguém regravando um pacote antigo, então ele descarta. O sensor continua transmitindo e gastando bateria, e nada chega até o contador passar de 4.812.',
          estado: 'falha',
        },
      ];
    default:
      return [JOIN_REQ, GW_FWD, NS_JS, JS_OK, ACCEPT, UPLINK, NS_AS, DOWN];
  }
}
