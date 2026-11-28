/*
 * Lesson 15.4: guided case "a placa não liga". The timer board of module 14
 * is dead (LD1 off) because C1 went short and blew F1. Each stage offers a
 * few actions; the right one moves on, the others answer with what really
 * happens (a wasted part, a pointless reading, a dangerous shortcut). The
 * student's actions become the service log at the end.
 *
 * Board: J1 (+12 V in) → F1 (1 A) → D1 (1N4007, in series) → +12 V rail,
 * with C1 (470 µF, 25 V) from the rail to GND.
 */

export type ActionKind = 'certo' | 'informa' | 'desperdicio' | 'perigo';

export interface Action {
  id: string;
  label: string;
  kind: ActionKind;
  /** What happens or what the meter shows (pt-BR). */
  result: string;
}

export interface Stage {
  id: string;
  /** What the technician knows at this point. */
  situation: string;
  question: string;
  actions: Action[];
}

export const STAGES: Stage[] = [
  {
    id: 'sintoma',
    situation:
      'A placa temporizadora chegou "morta": a fonte de parede de 12 V está ligada, mas o LED verde LD1 não acende e o relé não responde ao botão.',
    question: 'Qual é a primeira coisa a fazer?',
    actions: [
      {
        id: 'medir-fonte',
        label: 'Medir a tensão no borne J1, entre +12V e GND, com a fonte ligada',
        kind: 'certo',
        result:
          '12,3 V CC. A fonte está boa e a energia chega até a placa. O defeito está daqui para dentro.',
      },
      {
        id: 'trocar-555',
        label: 'Trocar o CI 555, que é o "cérebro" da placa',
        kind: 'desperdicio',
        result:
          'Nada muda: o LD1 continua apagado. Ele acende direto da alimentação e nem depende do 555. Trocar peça antes de medir é chute.',
      },
      {
        id: 'medir-led',
        label: 'Medir a tensão no LED LD1',
        kind: 'informa',
        result:
          '0 V. Confirma o sintoma (o LED não recebe nada), mas não diz onde a energia para. Comece pela entrada e vá para dentro.',
      },
    ],
  },
  {
    id: 'onde-para',
    situation:
      'A fonte entrega 12,3 V no J1. Entre o J1 e a trilha de +12 V da placa estão o fusível F1 e o diodo de proteção D1, em série.',
    question: 'Onde medir agora para dividir o caminho ao meio?',
    actions: [
      {
        id: 'depois-f1',
        label: 'No clipe de saída do F1, contra o GND',
        kind: 'certo',
        result:
          '0,0 V. Antes do F1 há 12,3 V; depois dele, nada. A energia para no F1. (Em cima do próprio fusível, você leria os 12,3 V inteiros: a tensão toda fica no ponto aberto.)',
      },
      {
        id: 'trilha',
        label: 'Na trilha de +12 V, no positivo do C1',
        kind: 'informa',
        result:
          '0,0 V. A energia não chega à trilha, mas ainda sobram dois suspeitos no caminho (F1 e D1). Meça entre eles para saber qual.',
      },
      {
        id: 'pino-8',
        label: 'No pino 8 do 555',
        kind: 'informa',
        result:
          '0,0 V. Longe demais da entrada: entre o J1 e o pino 8 há meia placa. Meça perto da entrada, um ponto de cada vez.',
      },
    ],
  },
  {
    id: 'fusivel',
    situation: 'A tensão some no F1. Você desliga a fonte da tomada.',
    question: 'E agora?',
    actions: [
      {
        id: 'testar-f1',
        label: 'Tirar o F1 dos clipes e medir a continuidade',
        kind: 'certo',
        result:
          'OL, sem bip: F1 está aberto. E o vidro está escuro por dentro, espelhado: ele rompeu de forma violenta, como num curto.',
      },
      {
        id: 'fusivel-novo',
        label: 'Pôr um fusível novo e ligar a fonte',
        kind: 'desperdicio',
        result:
          'Estalo: o fusível novo rompe na hora. A causa continua lá. Fusível que rompe é sintoma; trocá-lo sem achar o motivo só gasta fusível.',
      },
      {
        id: 'fio-no-fusivel',
        label: 'Ligar um pedaço de fio no lugar do fusível para testar',
        kind: 'perigo',
        result:
          'Nunca. Sem a proteção, o curto que rompeu o F1 vai puxar toda a corrente que a fonte consegue dar: trilha queimando, fonte danificada, risco de fogo.',
      },
    ],
  },
  {
    id: 'curto',
    situation:
      'F1 está aberto e rompeu de forma violenta. Isso quase sempre quer dizer um curto logo depois dele.',
    question: 'Antes de trocar o fusível, o que você faz?',
    actions: [
      {
        id: 'medir-curto',
        label: 'Medir a resistência entre o positivo do C1 (trilha de +12 V) e o GND',
        kind: 'certo',
        result:
          '0,4 Ω. Numa placa boa, essa leitura começa baixa e sobe (os capacitores carregando com a bateria do multímetro). Ficar parada em menos de 1 Ω é curto na alimentação.',
      },
      {
        id: 'tensao-de-novo',
        label: 'Medir a tensão na trilha de novo',
        kind: 'informa',
        result:
          'A fonte está desligada e o F1 fora: não há tensão nenhuma para medir. Com a placa sem energia, quem conta agora é o ohmímetro.',
      },
      {
        id: 'trocar-d1',
        label: 'Trocar o diodo D1',
        kind: 'desperdicio',
        result:
          'O D1 está em série, entre o F1 e a trilha. Mesmo em curto, ele só deixaria a corrente passar; não ligaria o +12 V ao GND. O curto está em outro lugar.',
      },
    ],
  },
  {
    id: 'isolar',
    situation:
      'Curto de 0,4 Ω entre +12 V e GND. Entre esses dois pontos estão o C1 (filtro, 470 µF), o 555 com o C4, o LED LD1 com o R1 e o lado do relé.',
    question: 'Como achar quem está em curto?',
    actions: [
      {
        id: 'levantar-c1',
        label: 'Dessoldar uma perna do C1 e medir a trilha de novo',
        kind: 'certo',
        result:
          'Com o C1 solto, a trilha mostra alguns quilo-ohms e subindo: o curto saiu junto com ele. Medindo o C1 sozinho: 0,3 Ω. O C1 está em curto por dentro.',
      },
      {
        id: 'tirar-555',
        label: 'Tirar o 555 do soquete e medir de novo',
        kind: 'informa',
        result:
          'Ainda 0,4 Ω. O 555 não é o culpado (bom saber, e foi barato: ele está num soquete). Continue isolando.',
      },
      {
        id: 'trocar-todos',
        label: 'Trocar todos os capacitores da placa',
        kind: 'desperdicio',
        result:
          'Funciona por acaso, mas custa caro, demora e cada solda nova é um defeito possível. Isole o culpado: levante uma perna e meça.',
      },
    ],
  },
  {
    id: 'conserto',
    situation:
      'O C1 está em curto e foi ele que rompeu o F1. O topo dele não estufou: nem todo capacitor ruim dá sinal visível.',
    question: 'Como fazer o conserto?',
    actions: [
      {
        id: 'trocar-certo',
        label:
          'C1 novo de 470 µF e 25 V (com o negativo na faixa da serigrafia) e F1 novo de 1 A; ligar e testar',
        kind: 'certo',
        result:
          'LD1 acende, 12,2 V no C1. Ao apertar DISPARO, o relé liga por cerca de 1 s e desliga. Placa consertada.',
      },
      {
        id: 'c1-16v',
        label: 'C1 de 470 µF e 16 V, que era o que havia na gaveta',
        kind: 'desperdicio',
        result:
          'Funciona, mas com folga pequena: 16 V numa alimentação de 12 V que pode subir com a fonte sem carga. Use a mesma tensão do original (25 V) ou maior.',
      },
      {
        id: 'f1-5a',
        label: 'F1 de 5 A, "para não queimar de novo"',
        kind: 'perigo',
        result:
          'O fusível maior não protege a placa: num próximo curto, a trilha ou o borne queimam antes dele. O fusível novo é sempre de mesma corrente e tipo.',
      },
    ],
  },
];

export interface LogEntry {
  stage: string;
  action: string;
  kind: ActionKind;
}

export interface Summary {
  steps: number;
  /** Readings or checks that informed but did not move on. */
  informative: number;
  /** Parts or time thrown away. */
  wasted: number;
  /** Unsafe actions. */
  dangerous: number;
}

export function summarize(log: LogEntry[]): Summary {
  return {
    steps: log.length,
    informative: log.filter((e) => e.kind === 'informa').length,
    wasted: log.filter((e) => e.kind === 'desperdicio').length,
    dangerous: log.filter((e) => e.kind === 'perigo').length,
  };
}

export const actionById = (stage: Stage, id: string): Action =>
  stage.actions.find((a) => a.id === id) ?? stage.actions[0]!;
