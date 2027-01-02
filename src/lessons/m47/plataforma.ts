/**
 * Lesson 47.1: five products and the platform each one needs. Every product
 * has one right choice; the feedback explains the deciding requirement.
 */

export type Plataforma = 'mcu' | 'linux' | 'ambos';

export const PLATAFORMAS: { id: Plataforma; nome: string }[] = [
  { id: 'mcu', nome: 'Microcontrolador' },
  { id: 'linux', nome: 'Linux embarcado' },
  { id: 'ambos', nome: 'Linux e um microcontrolador juntos' },
];

export interface Produto {
  id: string;
  nome: string;
  descricao: string;
  /** Requirements as short labels: what the student should weigh. */
  requisitos: string[];
  certo: Plataforma;
  porque: Record<Plataforma, string>;
}

export const PRODUTOS: Produto[] = [
  {
    id: 'termostato',
    nome: 'Sensor de temperatura sem fio a pilha',
    descricao:
      'Mede a temperatura de uma câmara fria a cada minuto e manda por rádio. Precisa durar dois anos com duas pilhas AA.',
    requisitos: [
      'Consumo de microampères dormindo',
      'Acorda e mede em milissegundos',
      'Custo baixo em volume',
    ],
    certo: 'mcu',
    porque: {
      mcu: 'Um microcontrolador dorme com poucos microampères e acorda em microssegundos. Um Linux gasta centenas de miliampères ligado e leva segundos para iniciar: as pilhas durariam dias.',
      linux:
        'O Linux não dorme tão fundo nem acorda tão rápido. Só a memória DRAM ligada já consome mais do que o sensor inteiro pode gastar.',
      ambos:
        'O Linux não acrescenta nada aqui e acaba com a bateria. Tudo o que o produto faz cabe num microcontrolador.',
    },
  },
  {
    id: 'inversor',
    nome: 'Controle de um motor trifásico',
    descricao:
      'Um inversor de frequência calcula a corrente das três fases e atualiza o PWM 20 mil vezes por segundo. Um atraso de dezenas de microssegundos pode queimar os transistores.',
    requisitos: [
      'Laço de controle a cada 50 µs',
      'Atraso previsível, sempre',
      'Proteção em microssegundos',
    ],
    certo: 'mcu',
    porque: {
      mcu: 'Isso é tempo real duro. Um microcontrolador com PWM e ADC por hardware garante o tempo de cada ciclo, e a proteção de sobrecorrente pode desligar o PWM sem passar pelo software.',
      linux:
        'O Linux comum não garante o tempo de resposta: uma gravação no cartão ou uma interrupção de rede podem atrasar o laço. Mesmo com o PREEMPT_RT, ninguém confia a proteção dos transistores a ele.',
      ambos:
        'Dá para pôr um Linux para a tela e a rede, mas o pedido aqui é só o controle, que fica no microcontrolador. Sem tela e sem rede, o Linux é custo à toa.',
    },
  },
  {
    id: 'gateway',
    nome: 'Gateway de sensores de uma fábrica',
    descricao:
      'Lê 30 medidores por RS-485 e sensores Bluetooth, guarda os dados quando a internet cai e publica tudo em MQTT com TLS. Recebe atualizações remotas.',
    requisitos: [
      'Vários protocolos de rede ao mesmo tempo',
      'Armazenar dias de dados',
      'TLS, VPN e atualização remota',
    ],
    certo: 'linux',
    porque: {
      linux:
        'É o caso típico do Linux embarcado: pilhas de rede prontas, TLS, banco de dados local, serviços que reiniciam sozinhos e atualização A/B. Fazer tudo isso num microcontrolador é possível, mas dá muito mais trabalho.',
      mcu: 'Um microcontrolador grande faz MQTT com TLS, mas guardar dias de dados, rodar VPN e atualizar vários protocolos ao mesmo tempo fica apertado e caro de manter.',
      ambos:
        'Não há nenhum requisito de tempo real forte aqui: o RS-485 a 9.600 bit/s o Linux trata bem. Um segundo chip só aumentaria o custo.',
    },
  },
  {
    id: 'camera',
    nome: 'Câmera que reconhece placas de carro',
    descricao:
      'Na portaria de um condomínio, grava vídeo Full HD, reconhece a placa do carro e abre o portão. Mostra a imagem num aplicativo.',
    requisitos: ['Vídeo Full HD', 'Rede neural de visão', 'Centenas de MB de memória'],
    certo: 'linux',
    porque: {
      linux:
        'Vídeo em Full HD pede um processador de aplicação com codificador de vídeo e, de preferência, um acelerador de rede neural. Os drivers da câmera e do codificador existem para Linux.',
      mcu: 'Um microcontrolador reconhece imagens pequenas (o M32 mostra isso), mas não grava Full HD nem tem memória para a rede neural de placas.',
      ambos:
        'O portão pode ser acionado por um relé do próprio processador. Um microcontrolador só se justificaria se houvesse controle de motor ou tempo real.',
    },
  },
  {
    id: 'impressora',
    nome: 'Impressora 3D com tela e Wi-Fi',
    descricao:
      'Tem tela sensível ao toque, recebe arquivos pela rede e mostra a câmera. Ao mesmo tempo, gera os pulsos de quatro motores de passo com precisão de microssegundos.',
    requisitos: [
      'Interface gráfica e rede',
      'Pulsos dos motores sem atraso',
      'Proteção do aquecedor',
    ],
    certo: 'ambos',
    porque: {
      ambos:
        'É a divisão clássica: o Linux cuida da tela, da rede e dos arquivos, e um microcontrolador gera os pulsos dos motores e vigia a temperatura. Os dois conversam por serial ou USB. Muitas impressoras e robôs são assim.',
      linux:
        'O Linux sozinho pode perder passos dos motores quando o sistema está ocupado, e a proteção do aquecedor não deve depender de um sistema que pode travar.',
      mcu: 'Um microcontrolador move os motores muito bem, mas tela com toque, rede e câmera ao mesmo tempo passam do que ele faz com conforto.',
    },
  },
];

/** How many answers are right. */
export function acertos(respostas: Partial<Record<string, Plataforma>>): number {
  return PRODUTOS.filter((p) => respostas[p.id] === p.certo).length;
}

/** Typical numbers of each platform (orders of magnitude, not a datasheet). */
export const COMPARACAO = [
  { criterio: 'Consumo dormindo', mcu: '1 a 10 µA', linux: 'dezenas de mA (suspenso)' },
  { criterio: 'Consumo rodando', mcu: '5 a 100 mW', linux: '1 a 5 W' },
  { criterio: 'Tempo até funcionar', mcu: 'milissegundos', linux: '2 a 30 s' },
  { criterio: 'Memória', mcu: '16 KB a 1 MB de RAM', linux: '64 MB a 8 GB de DRAM' },
  { criterio: 'Tempo real', mcu: 'previsível em µs', linux: 'sem garantia (PREEMPT_RT ajuda)' },
  { criterio: 'Rede, telas e arquivos', mcu: 'com esforço', linux: 'prontos no sistema' },
];
