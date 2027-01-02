/**
 * Lesson 39.8: three "firmware bugs" that are hardware. Each case has a
 * complaint, the log the firmware left, places to put the scope probe, the
 * diagnoses to pick from, and the trace after the fix. Waveforms are
 * deterministic sketches of what a scope shows in each situation.
 */

type Pt = readonly [number, number];

export type CasoId = 'botao' | 'bomba' | 'serial';

export interface Ponto {
  id: string;
  label: string;
  /** Volts per division and time per division for a readable screen. */
  perDiv: number;
  zeroDiv: number;
  onda: (corrigido: boolean) => Pt[];
  /** What the trace shows, for screen readers. */
  descreve: (corrigido: boolean) => string;
}

export interface Opcao {
  id: string;
  texto: string;
  certo?: boolean;
  feedback: string;
}

export interface Caso {
  id: CasoId;
  titulo: string;
  queixa: string;
  log: string[];
  tDiv: number;
  t0: number;
  pontos: Ponto[];
  opcoes: Opcao[];
  conserto: string;
  /** Threshold lines on the first point (V). */
  limiares?: { value: number; label: string }[];
}

function amostrar(t0: number, t1: number, n: number, f: (t: number) => number): Pt[] {
  const pts: Pt[] = [];
  for (let k = 0; k <= n; k++) {
    const t = t0 + ((t1 - t0) * k) / n;
    pts.push([t, f(t)]);
  }
  return pts;
}

/** Small fixed "noise" so traces look measured, not drawn. */
function ruido(t: number, amp: number): number {
  return amp * (Math.sin(t * 91_331) * 0.6 + Math.sin(t * 57_719 + 1.3) * 0.4);
}

export const CASOS: Caso[] = [
  {
    id: 'botao',
    titulo: 'O botão que se aperta sozinho',
    queixa:
      'O alarme dispara sozinho, quase sempre à noite, quando alguém acende a luz da sala. O botão de teste fica na ponta de um fio de 1,5 m.',
    log: [
      'I (120385) app: botão apertado',
      'I (120402) app: botão apertado',
      'I (120419) app: botão apertado',
      '(três eventos em 34 ms: ninguém aperta um botão assim)',
    ],
    tDiv: 5e-3,
    t0: 0,
    limiares: [
      { value: 2.31, label: 'VIH 2,31 V' },
      { value: 0.99, label: 'VIL 0,99 V' },
    ],
    pontos: [
      {
        id: 'pino',
        label: 'No pino do botão',
        perDiv: 1,
        zeroDiv: -2,
        onda: (c) =>
          amostrar(0, 0.05, 500, (t) =>
            c ? 3.3 + ruido(t, 0.02) : 1.65 + 1.5 * Math.sin(2 * Math.PI * 60 * t) + ruido(t, 0.08),
          ),
        descreve: (c) =>
          c
            ? 'Linha reta em 3,3 V: o pull-up segura o pino em 1 até alguém apertar.'
            : 'Uma senoide de 60 Hz com 3 V de pico a pico, que cruza os dois limiares lógicos a cada ciclo.',
      },
      {
        id: 'vdd',
        label: 'No 3,3 V da placa',
        perDiv: 1,
        zeroDiv: -2,
        onda: () => amostrar(0, 0.05, 200, (t) => 3.3 + ruido(t, 0.02)),
        descreve: () => 'Linha reta em 3,3 V, com ruído de poucos milivolts.',
      },
    ],
    opcoes: [
      {
        id: 'flutuante',
        texto: 'Entrada flutuante: sem pull-up, o fio longo capta os 60 Hz da fiação',
        certo: true,
        feedback: 'Isso. Com o botão solto, nada define o nível do pino e o fio vira antena.',
      },
      {
        id: 'debounce',
        texto: 'Falta debounce no firmware',
        feedback:
          'Debounce trata dezenas de pulsos logo depois de um aperto real. Aqui não houve aperto.',
      },
      {
        id: 'isr',
        texto: 'A interrupção do botão está com prioridade errada',
        feedback: 'Prioridade muda a ordem de atendimento, não cria eventos que não existiram.',
      },
      {
        id: 'alimentacao',
        texto: 'A alimentação de 3,3 V está com ruído',
        feedback: 'Meça: o 3,3 V está limpo. O problema está no pino.',
      },
    ],
    conserto:
      'Pull-up de 10 kΩ no pino (ou o interno, para fios curtos), um capacitor de 100 nF junto do conector e, para fios longos, um resistor série de 1 kΩ. O firmware pode ainda exigir 20 ms de nível estável.',
  },
  {
    id: 'bomba',
    titulo: 'A placa que reinicia quando a bomba liga',
    queixa:
      'A placa controla uma bomba de 12 V por um MOSFET. Às vezes, quando a bomba liga, a placa reinicia. O log depois do reset mostra a causa.',
    log: [
      'I (5021) app: ligando a bomba',
      '(a placa reinicia)',
      'I (12) app: causa do reset: BROWNOUT',
      'I (15) app: placa do sensor, versão 1.0',
    ],
    tDiv: 2e-3,
    t0: -2e-3,
    pontos: [
      {
        id: 'vdd',
        label: '3,3 V medido no terra da fonte',
        perDiv: 1,
        zeroDiv: -3,
        onda: (c) =>
          amostrar(-2e-3, 18e-3, 400, (t) => {
            if (c || t < 0) return 3.3 + ruido(t, 0.02);
            return 3.3 - 1.0 * Math.exp(-t / 4e-3) + ruido(t, 0.05);
          }),
        descreve: (c) =>
          c
            ? 'Linha reta em 3,3 V, mesmo quando a bomba liga.'
            : 'Quando a bomba liga, o 3,3 V medido contra o terra da fonte cai 1 V e volta devagar, em uns 10 ms.',
      },
      {
        id: 'gnd',
        label: 'Terra da placa contra o terra da fonte',
        perDiv: 0.5,
        zeroDiv: -2,
        onda: (c) =>
          amostrar(-2e-3, 18e-3, 400, (t) => {
            if (c || t < 0) return ruido(t, 0.01);
            return 0.9 * Math.exp(-t / 4e-3) + 0.15 + ruido(t, 0.04);
          }),
        descreve: (c) =>
          c
            ? 'Zero: o terra da placa e o da fonte estão no mesmo potencial.'
            : 'O terra da placa sobe quase 1 V na partida e fica 0,15 V acima do terra da fonte enquanto a bomba roda.',
      },
    ],
    opcoes: [
      {
        id: 'terra',
        texto: 'A corrente da bomba volta pelo mesmo fio de terra da placa',
        certo: true,
        feedback:
          'Isso. A partida da bomba puxa vários ampères pelo fio de terra comum: o terra da placa sobe e o chip vê o 3,3 V cair.',
      },
      {
        id: 'watchdog',
        texto: 'O watchdog reinicia porque a rotina da bomba demora',
        feedback:
          'A causa registrada é BROWNOUT, não watchdog. Leia o log antes de suspeitar do código.',
      },
      {
        id: 'pilha',
        texto: 'Estouro de pilha ao ligar a bomba',
        feedback: 'Estouro de pilha costuma dar HardFault, e a causa registrada seria outra.',
      },
      {
        id: 'mosfet',
        texto: 'O MOSFET está queimado',
        feedback: 'A bomba liga e roda: o MOSFET conduz. O problema é por onde a corrente volta.',
      },
    ],
    conserto:
      'Terra em estrela: a volta da bomba vai direto à fonte, por um fio próprio, e a placa liga ao terra num ponto só. Capacitor grande na alimentação da bomba, diodo de roda livre no motor e, se possível, alimentação separada para a lógica.',
  },
  {
    id: 'serial',
    titulo: 'Letras estranhas na serial',
    queixa:
      'Um sensor manda leituras por uma serial TTL de 3,3 V, num cabo de 10 m que passa junto dos fios de um inversor de frequência. De vez em quando chegam letras trocadas e a leitura sai errada.',
    log: [
      'T=24,8 U=61',
      'T=24,8 U=61',
      'T=2\u00bf,8 U=6\u0111',
      'T=24,9 U=61',
      '(uma linha corrompida a cada poucos minutos)',
    ],
    tDiv: 20e-6,
    t0: 0,
    pontos: [
      {
        id: 'rx',
        label: 'No pino RX da placa que recebe',
        perDiv: 1,
        zeroDiv: -2,
        onda: (c) =>
          amostrar(0, 200e-6, 800, (t) => {
            const bit = Math.floor(t / 8.68e-6);
            const bits = [1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 1, 1];
            const nivel = (bits[bit % bits.length] ?? 1) * 3.3;
            if (c) return nivel + ruido(t, 0.03);
            const espigao = Math.abs(t - 83e-6) < 1.2e-6 ? -2.8 * Math.cos((t - 83e-6) * 1.3e6) : 0;
            const espigao2 =
              Math.abs(t - 151e-6) < 1.2e-6 ? 2.4 * Math.cos((t - 151e-6) * 1.3e6) : 0;
            return nivel + espigao + espigao2 + ruido(t, 0.25);
          }),
        descreve: (c) =>
          c
            ? 'Bits limpos em 0 e 3,3 V.'
            : 'Os bits da serial com ruído e dois espigões de quase 3 V, em sincronia com o chaveamento do inversor; um deles derruba um bit em 1.',
      },
    ],
    opcoes: [
      {
        id: 'emi',
        texto: 'Interferência: o cabo longo, sem blindagem e junto do inversor, capta os pulsos',
        certo: true,
        feedback:
          'Isso. Sinal de 3,3 V referido ao terra, em 10 m de cabo, perto de um inversor: cada pulso dele entra no cabo.',
      },
      {
        id: 'baud',
        texto: 'O baud rate está errado',
        feedback:
          'Com baud errado, quase todas as linhas sairiam ruins, não uma a cada poucos minutos.',
      },
      {
        id: 'buffer',
        texto: 'O buffer de recepção transborda',
        feedback: 'Transbordar perde bytes inteiros, não troca bits dentro de um caractere.',
      },
      {
        id: 'sprintf',
        texto: 'O sprintf do sensor formata errado',
        feedback:
          'Um erro de formatação apareceria sempre com o mesmo valor. Aqui é aleatório e some com o inversor desligado.',
      },
    ],
    conserto:
      'Para 10 m em ambiente industrial, RS-485 diferencial em par trançado blindado, com a blindagem aterrada num ponto, e o cabo longe dos fios de potência. No firmware, um CRC em cada mensagem para descartar o que chegar corrompido (o M40 e o M50 detalham).',
  },
];

export function caso(id: CasoId): Caso {
  return CASOS.find((c) => c.id === id)!;
}

/** Number of logic transitions a trace causes on a pin with the given thresholds (Schmitt). */
export function transicoes(pts: readonly Pt[], vih: number, vil: number): number {
  let estado = (pts[0]?.[1] ?? 0) > vih ? 1 : 0;
  let n = 0;
  for (const [, v] of pts) {
    if (estado === 0 && v > vih) {
      estado = 1;
      n++;
    } else if (estado === 1 && v < vil) {
      estado = 0;
      n++;
    }
  }
  return n;
}
