/**
 * Lesson 32.10: the voice-controlled light of the workshop (ESP32-S3 board,
 * I2S MEMS microphone, a keyword model trained on "liga", "desliga", noise
 * and other words, a MOSFET that drives a 12 V LED strip) with one fault
 * each. The student runs checks, reads the results and names the fault.
 * Readings are typical of this project, as the lesson says.
 */

export interface ProjectCheck {
  id: string;
  label: string;
  /** Result on a working project. */
  normal: string;
}

export const CHECKS: ProjectCheck[] = [
  {
    id: 'serial',
    label: 'Ler o monitor serial desde a partida',
    normal: '"Modelo carregado. Arena: 38 kB de 60 kB. Ouvindo." e uma linha por detecção',
  },
  {
    id: 'taxa',
    label: 'Conferir a taxa de amostragem no programa',
    normal: '16.000 amostras por segundo, igual à usada para gravar os dados de treino',
  },
  {
    id: 'gravar',
    label: 'Gravar 1 s pelo microfone da placa e ver a forma de onda',
    normal: 'A voz ocupa perto de metade da escala, sem encostar nos limites',
  },
  {
    id: 'acerto',
    label: 'Comparar o acerto no treino e no teste',
    normal: 'Treino 95 %, teste 93 %',
  },
  {
    id: 'pessoas',
    label: 'Pedir a três pessoas que digam "liga" dez vezes cada',
    normal: '27 de 30 acendem a luz',
  },
  {
    id: 'tv',
    label: 'Deixar a TV ligada uma hora, sem ninguém falar',
    normal: 'Nenhuma ou uma ativação falsa',
  },
  {
    id: 'tensao',
    label: 'Osciloscópio no 3,3 V da placa enquanto a fita acende',
    normal: '3,3 V firme, com uma ondulação de poucos milivolts',
  },
  {
    id: 'tempo',
    label: 'Medir o tempo de cada inferência',
    normal: 'Cerca de 15 ms, quatro vezes por segundo',
  },
];

export interface ProjectFault {
  id: string;
  label: string;
  symptom: string;
  /** Results that differ from `normal`. */
  results: Record<string, string>;
  explanation: string;
}

export const FAULTS: ProjectFault[] = [
  {
    id: 'taxa-errada',
    label: 'Taxa de amostragem diferente da do treino',
    symptom: 'Não reconhece ninguém, nem quem gravou os dados. No computador o modelo acertava.',
    results: {
      taxa: '8.000 amostras por segundo; os dados de treino foram gravados a 16.000',
      pessoas: '0 de 30',
      acerto: 'Treino 95 %, teste 93 % (no computador, com os arquivos originais)',
    },
    explanation:
      'A 8 kHz, cada segundo vira 8.000 amostras: o programa junta duas janelas de fala numa só e o espectrograma fica espremido e sem os agudos. O modelo nunca viu nada parecido. O que entra no modelo na placa tem que ser feito exatamente como nos dados de treino.',
  },
  {
    id: 'ganho-alto',
    label: 'Ganho do microfone alto demais (saturando)',
    symptom: 'Funciona quando a pessoa fala baixinho ou longe. Falando normal, perto, não acende.',
    results: {
      gravar: 'A voz bate no limite da escala e fica achatada nos picos',
      pessoas: '9 de 30, quase todos de quem falou mais longe',
    },
    explanation:
      'Com o ganho digital alto, a voz normal satura: os picos achatam e aparecem harmônicos que não existiam, e o espectrograma muda. Os dados de treino foram gravados com ganho menor. Baixar o ganho para a voz ocupar metade da escala resolve.',
  },
  {
    id: 'uma-voz',
    label: 'Dados de treino de uma pessoa só',
    symptom: 'Funciona perfeito com o dono. Com a esposa e com as crianças, quase nunca.',
    results: {
      pessoas: '10 de 10 com o dono; 3 de 20 com os outros',
      acerto: 'Treino 99 %, teste 98 % (o teste também só tem a voz do dono)',
    },
    explanation:
      'O modelo aprendeu a voz de uma pessoa, não a palavra. O conjunto de teste tinha o mesmo defeito, por isso o número parecia ótimo. A solução é gravar várias pessoas, de idades e sotaques diferentes, e separar no teste pessoas que não estão no treino.',
  },
  {
    id: 'sem-ruido',
    label: 'Sem a classe "ruído" no treino',
    symptom: 'A luz acende sozinha à noite, quando a TV está ligada.',
    results: {
      tv: '17 ativações falsas em uma hora',
      pessoas: '29 de 30',
    },
    explanation:
      'Se o modelo só conhece "liga" e "desliga", ele precisa escolher um dos dois para tudo que ouve, inclusive a novela. Faltam as classes "ruído" e "outras palavras", com horas de som de casa, e um limiar de confiança com confirmação em duas janelas.',
  },
  {
    id: 'arena-pequena',
    label: 'Memória de trabalho (arena) pequena demais',
    symptom: 'A placa liga, pisca o LED e reinicia sem parar. Não ouve nada.',
    results: {
      serial:
        '"Falha ao alocar os tensores: faltam 9.216 bytes. Arena: 32 kB." e a placa reinicia em seguida',
      tempo: 'Não dá para medir: o modelo nunca roda',
    },
    explanation:
      'O modelo precisa de uns 41 kB de memória de trabalho, e o programa reservou 32 kB depois de uma atualização do modelo. A mensagem do monitor serial diz exatamente quanto falta. Aumentar a arena (ou usar a PSRAM) resolve.',
  },
  {
    id: 'fonte-fraca',
    label: 'Fonte fraca: a placa reinicia quando a fita acende',
    symptom: 'Reconhece o "liga", a fita pisca e a placa reinicia. Às vezes a luz fica acesa.',
    results: {
      serial: '"Detecção: liga (0,94)" e logo depois "Reinício por queda de tensão (brownout)"',
      tensao: 'Cai para 2,6 V por alguns milissegundos quando o MOSFET liga a fita',
    },
    explanation:
      'A fita de LED e a placa estão no mesmo carregador de 12 V fraco, com um regulador pequeno. Quando a fita liga, a tensão cai e o detector de subtensão do chip reinicia tudo. Fonte com folga, capacitor grande perto da placa e fios separados para a fita resolvem.',
  },
  {
    id: 'sobreajuste',
    label: 'Modelo grande demais para os poucos dados (sobreajuste)',
    symptom: 'Acerta as gravações antigas, mas erra muito com frases novas, mesmo do dono.',
    results: {
      acerto: 'Treino 100 %, teste 61 %',
      pessoas: '14 de 30',
    },
    explanation:
      'Com 40 gravações e um modelo de 200 mil parâmetros, a rede decorou os exemplos de treino. A diferença entre o acerto no treino e no teste denuncia. Mais dados, um modelo menor e variações (ruído, volume, velocidade) nos exemplos resolvem.',
  },
];

export const result = (fault: ProjectFault, check: string) =>
  fault.results[check] ?? CHECKS.find((c) => c.id === check)!.normal;
