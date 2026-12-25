/**
 * Lesson 28.10: the AM receiver of the workshop (antenna and ground, tuned
 * circuit with a ferrite coil and a variable capacitor, germanium diode
 * detector, one-transistor audio amplifier on a 9 V battery) with one fault
 * each. The student runs checks, reads the results and names the fault.
 * Readings are typical of this receiver, as the lesson says.
 */

export interface RadioCheck {
  id: string;
  label: string;
  /** Result on a working receiver. */
  normal: string;
}

export const CHECKS: RadioCheck[] = [
  {
    id: 'inspecao',
    label: 'Olhar a antena, o fio de terra e os bornes',
    normal: 'Antena esticada e isolada, terra preso firme na haste, bornes apertados',
  },
  {
    id: 'girar',
    label: 'Girar o dial de ponta a ponta, ouvindo',
    normal: 'Três estações, cada uma num ponto diferente do giro',
  },
  {
    id: 'fone',
    label: 'Fone de alta impedância direto na saída do detector',
    normal: 'Ouve a estação forte, baixinho mas claro',
  },
  {
    id: 'rf',
    label: 'Osciloscópio no circuito sintonizado, na estação forte',
    normal: 'Senoide rápida (cerca de 640 kHz) de uns 0,8 V de pico, com o envelope seguindo o som',
  },
  {
    id: 'detector',
    label: 'Osciloscópio na saída do detector',
    normal: 'Áudio de algumas centenas de milivolts por cima de um nível contínuo',
  },
  {
    id: 'base',
    label: 'Osciloscópio na base do transistor',
    normal: 'O mesmo áudio, agora em torno do nível de polarização (cerca de 0,65 V)',
  },
  {
    id: 'saida',
    label: 'Osciloscópio no coletor do transistor',
    normal: 'Áudio maior, alguns volts de pico a pico, sem achatar',
  },
  {
    id: 'bateria',
    label: 'Tensão da bateria com o rádio tocando alto',
    normal: '8,8 V, firme',
  },
  {
    id: 'vce',
    label: 'Tensão no coletor, sem sinal',
    normal: 'Cerca de 5 V, perto da metade da bateria',
  },
  {
    id: 'bobina',
    label: 'Continuidade da bobina, com o rádio desligado',
    normal: 'Poucos ohms',
  },
  {
    id: 'diodo',
    label: 'Diodo fora da placa, no modo diodo do multímetro',
    normal: 'Cerca de 0,25 V num sentido e OL no outro',
  },
  {
    id: 'cv',
    label: 'Ohmímetro no capacitor variável, girando o eixo de ponta a ponta',
    normal: 'OL em todo o giro',
  },
  {
    id: 'ruido',
    label: 'Desligar o carregador de celular e a lâmpada LED do cômodo',
    normal: 'Nada muda',
  },
];

export interface RadioFault {
  id: string;
  label: string;
  symptom: string;
  /** Results that differ from `normal`. */
  results: Record<string, string>;
  explanation: string;
}

export const FAULTS: RadioFault[] = [
  {
    id: 'diodo-aberto',
    label: 'Diodo detector aberto',
    symptom: 'Silêncio total em qualquer ponto do dial. Ontem funcionava.',
    results: {
      girar: 'Silêncio em todo o giro',
      fone: 'Silêncio',
      detector: 'Zero, nem nível contínuo',
      base: 'Só o nível de polarização, sem áudio',
      saida: 'Nenhum áudio',
      diodo: 'OL nos dois sentidos',
    },
    explanation:
      'A rádio chega ao circuito sintonizado (o osciloscópio mostra a portadora), mas nada sai do detector. Um diodo de germânio aberto, quebrado por calor de solda ou por um tranco, faz exatamente isso.',
  },
  {
    id: 'bobina-aberta',
    label: 'Bobina interrompida',
    symptom: 'Um murmúrio fraco de várias rádios ao mesmo tempo, e o dial não muda nada.',
    results: {
      girar: 'O mesmo murmúrio misturado em todo o giro',
      fone: 'Várias estações juntas, muito fracas',
      rf: 'Poucos milivolts, uma mistura sem frequência definida',
      detector: 'Áudio fraquíssimo e embolado',
      base: 'Áudio fraquíssimo e embolado',
      saida: 'Áudio fraco e embolado',
      bobina: 'OL',
    },
    explanation:
      'Sem a bobina não há circuito ressonante: o capacitor variável sozinho não escolhe frequência nenhuma, e o detector recebe um pouco de todas as estações. O fio fino da bobina costuma romper no ponto em que é soldado.',
  },
  {
    id: 'cv-curto',
    label: 'Placas do capacitor variável encostando',
    symptom: 'Pega duas estações, mas numa parte do giro só dá estalos e silêncio.',
    results: {
      girar: 'Estações no começo e no meio do giro; no fim, estalos e silêncio',
      cv: 'Zero ohm num trecho do giro, OL no resto',
      rf: 'Normal na estação forte; some quando o eixo entra no trecho ruim',
    },
    explanation:
      'Uma placa torta do capacitor variável encosta na outra num trecho do giro e põe o circuito sintonizado em curto. O ohmímetro girando o eixo mostra o ponto exato. Endireitar a placa, com o rádio desligado, resolve.',
  },
  {
    id: 'sem-terra',
    label: 'Fio de terra solto',
    symptom:
      'Funciona, mas muito mais baixo do que antes, e o volume muda quando alguém encosta no rádio.',
    results: {
      inspecao: 'O fio de terra saiu do borne',
      girar: 'As três estações, todas muito fracas',
      fone: 'A estação forte, quase inaudível',
      rf: 'Cerca de um décimo do normal',
      detector: 'Áudio de poucos milivolts',
      base: 'Áudio de poucos milivolts',
      saida: 'Áudio pequeno, mas limpo',
    },
    explanation:
      'A antena e o terra formam juntos o caminho da corrente de rádio. Sem o terra, o sinal cai muito. A mão de quem encosta vira um terra improvisado, por isso o volume muda.',
  },
  {
    id: 'bateria-fraca',
    label: 'Bateria fraca',
    symptom: 'O fone no detector toca bem, mas na caixinha de som o som sai rouco.',
    results: {
      saida: 'Áudio torto: o pico de cima achata nas partes altas do som',
      bateria: '5,8 V, caindo mais nos picos do som',
      vce: 'Cerca de 4 V: a folga até a bateria encolheu',
    },
    explanation:
      'O detector não depende da bateria: por isso o fone no detector toca bem. O amplificador sim. Com menos de 6 V, a polarização muda e sobra pouca folga entre o coletor e a bateria: os picos altos do som achatam.',
  },
  {
    id: 'acoplamento-aberto',
    label: 'Capacitor de acoplamento aberto',
    symptom: 'O fone direto no detector toca normal. Na caixinha de som, nada.',
    results: {
      base: 'Só o nível de polarização, sem áudio',
      saida: 'Nenhum áudio',
    },
    explanation:
      'O áudio existe na saída do detector e some antes da base. A única peça entre os dois é o capacitor de acoplamento. Um eletrolítico velho ou com o terminal rompido abre.',
  },
  {
    id: 'interferencia',
    label: 'Interferência de aparelho próximo',
    symptom: 'As estações estão lá, mas com um chiado e um zumbido por cima, pior à noite.',
    results: {
      fone: 'Estação com chiado e zumbido por cima',
      rf: 'Portadora com rajadas de ruído',
      detector: 'Áudio com zumbido e chiado',
      ruido: 'O chiado e o zumbido somem',
    },
    explanation:
      'Fontes chaveadas baratas (carregadores, lâmpadas LED, reatores) irradiam ruído na faixa de ondas médias. O receptor está bom; o problema é o vizinho. Afastar a antena, trocar a fonte ou pôr ferrite no cabo dela resolve.',
  },
];

export const result = (fault: RadioFault, check: string) =>
  fault.results[check] ?? CHECKS.find((c) => c.id === check)!.normal;
