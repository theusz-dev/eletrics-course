/**
 * Lesson 53.7: FMEA of the heater (severity, occurrence and detection from 1
 * to 10, RPN = S × O × D) and a small fault tree with AND and OR gates. The
 * numbers are illustrative, chosen to be plausible, not taken from a database.
 */

export interface Acao {
  id: string;
  texto: string;
  /** New values after the action; missing keys stay as they were. */
  s?: number;
  o?: number;
  d?: number;
}

export interface ModoDeFalha {
  id: string;
  item: string;
  modo: string;
  efeito: string;
  s: number;
  o: number;
  d: number;
  acoes: Acao[];
}

export const FMEA: ModoDeFalha[] = [
  {
    id: 'ntc-aberto',
    item: 'Sensor NTC',
    modo: 'Fio rompido (circuito aberto)',
    efeito: 'O firmware lê −40 °C e aquece sem parar',
    s: 9,
    o: 4,
    d: 7,
    acoes: [{ id: 'faixa', texto: 'Verificar se a leitura está na faixa possível', d: 2 }],
  },
  {
    id: 'ntc-solto',
    item: 'Sensor NTC',
    modo: 'Descola do aquecedor',
    efeito: 'Lê a temperatura do ar; a água passa muito do ponto',
    s: 9,
    o: 3,
    d: 8,
    acoes: [
      { id: 'segundo', texto: 'Segundo sensor comparado com o primeiro', d: 3 },
      { id: 'fixacao', texto: 'Presilha metálica e pasta térmica', o: 1 },
    ],
  },
  {
    id: 'rele-colado',
    item: 'Relé',
    modo: 'Contatos colados',
    efeito: 'O aquecedor não desliga mesmo com o comando aberto',
    s: 10,
    o: 3,
    d: 9,
    acoes: [
      { id: 'monitor', texto: 'Medir a corrente do aquecedor e comparar com o comando', d: 3 },
      { id: 'limitador', texto: 'Limitador térmico independente em série', s: 5 },
    ],
  },
  {
    id: 'firmware-travado',
    item: 'Microcontrolador',
    modo: 'Firmware trava num laço',
    efeito: 'A saída congela no último estado, talvez ligada',
    s: 9,
    o: 3,
    d: 8,
    acoes: [{ id: 'watchdog', texto: 'Watchdog de janela com reinício em estado seguro', d: 2 }],
  },
  {
    id: 'queda-fonte',
    item: 'Fonte',
    modo: 'Queda de tensão',
    efeito: 'O microcontrolador reinicia e o aquecedor para por alguns segundos',
    s: 3,
    o: 5,
    d: 4,
    acoes: [{ id: 'bod', texto: 'Detector de subtensão (brown-out) ligado', d: 2 }],
  },
  {
    id: 'display',
    item: 'Display',
    modo: 'Segmento queimado',
    efeito: 'O visor mostra um número errado',
    s: 2,
    o: 4,
    d: 6,
    acoes: [{ id: 'teste-display', texto: 'Acender todos os segmentos ao ligar', d: 2 }],
  },
];

export interface LinhaAvaliada {
  modo: ModoDeFalha;
  s: number;
  o: number;
  d: number;
  npr: number;
  nprAntes: number;
}

export function npr(s: number, o: number, d: number): number {
  return s * o * d;
}

export function avaliar(escolhas: Readonly<Record<string, string>>): LinhaAvaliada[] {
  return FMEA.map((m) => {
    const a = m.acoes.find((x) => x.id === escolhas[m.id]);
    const s = a?.s ?? m.s;
    const o = a?.o ?? m.o;
    const d = a?.d ?? m.d;
    return { modo: m, s, o, d, npr: npr(s, o, d), nprAntes: npr(m.s, m.o, m.d) };
  }).sort((x, y) => y.npr - x.npr || y.s - x.s);
}

/* ---------- Fault tree ---------- */

export const P_SENSOR_BAIXO = 1e-3;
export const P_FIRMWARE_TRAVADO = 5e-4;
export const P_RELE_COLADO = 2e-4;
export const P_LIMITADOR_FALHA = 1e-3;

export const pOu = (...p: number[]) => 1 - p.reduce((acc, x) => acc * (1 - x), 1);
export const pE = (...p: number[]) => p.reduce((acc, x) => acc * x, 1);

export interface ConfigArvore {
  limitador: boolean;
  /** The cutoff opens the same relay as the controller: a common cause. */
  mesmoRele: boolean;
}

export interface Arvore {
  controleFalhaLigado: number;
  topo: number;
}

/** Probability per year that the heater overheats. */
export function arvore(cfg: ConfigArvore): Arvore {
  const controleFalhaLigado = pOu(P_SENSOR_BAIXO, P_FIRMWARE_TRAVADO, P_RELE_COLADO);
  if (!cfg.limitador) return { controleFalhaLigado, topo: controleFalhaLigado };
  if (cfg.mesmoRele) {
    const semRele = pOu(P_SENSOR_BAIXO, P_FIRMWARE_TRAVADO);
    return { controleFalhaLigado, topo: pOu(P_RELE_COLADO, pE(semRele, P_LIMITADOR_FALHA)) };
  }
  return { controleFalhaLigado, topo: pE(controleFalhaLigado, P_LIMITADOR_FALHA) };
}

/** "1 em 590.000" */
export function umEm(p: number): string {
  const n = 1 / p;
  const sig = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return `1 em ${(Math.round(n / sig) * sig).toLocaleString('pt-BR')}`;
}
