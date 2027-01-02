/**
 * Lesson 53.5: the traceability matrix of the heater firmware, with gaps for
 * the student to diagnose: a vague requirement, a requirement without a test,
 * one without code, and a test (and code) that no requirement asked for.
 */

export type Diagnostico = 'ok' | 'vago' | 'sem-teste' | 'sem-codigo' | 'orfao';

export const DIAGNOSTICOS: { id: Diagnostico; texto: string }[] = [
  { id: 'ok', texto: 'Completo' },
  { id: 'vago', texto: 'Requisito não testável' },
  { id: 'sem-teste', texto: 'Falta o teste' },
  { id: 'sem-codigo', texto: 'Falta o código' },
  { id: 'orfao', texto: 'Falta o requisito' },
];

export interface LinhaMatriz {
  id: string;
  requisito: string;
  projeto: string;
  codigo: string;
  teste: string;
  certo: Diagnostico;
  explicacao: string;
}

export const MATRIZ: LinhaMatriz[] = [
  {
    id: 'REQ-01',
    requisito: 'Manter a água em 60 °C ± 2 °C depois do aquecimento inicial.',
    projeto: 'ARQ-3 Controle liga-desliga',
    codigo: 'controle.c: controle_passo()',
    teste: 'TST-01 Regime a 60 °C por 30 min',
    certo: 'ok',
    explicacao:
      'Requisito com número e tolerância, implementado e testado: a cadeia está completa.',
  },
  {
    id: 'REQ-02',
    requisito: 'Se a temperatura medida passar de 75 °C, abrir os dois relés em até 500 ms.',
    projeto: 'ARQ-5 Corte por temperatura',
    codigo: 'seguranca.c: seg_corte_alta()',
    teste: '',
    certo: 'sem-teste',
    explicacao:
      'Existe código, mas nada prova que ele funciona nem que cumpre os 500 ms. É a lacuna mais perigosa: todo mundo acha que está feito.',
  },
  {
    id: 'REQ-03',
    requisito: 'O aquecedor deve ser seguro e confiável.',
    projeto: '',
    codigo: '',
    teste: '',
    certo: 'vago',
    explicacao:
      'Não existe teste que diga se passou ou não. Isso é um objetivo; precisa virar requisitos medíveis, como o REQ-02 e o REQ-04.',
  },
  {
    id: 'REQ-04',
    requisito:
      'Se os dois sensores discordarem em mais de 5 °C por 2 s, entrar em estado seguro e acender o alarme.',
    projeto: 'ARQ-6 Comparação de canais',
    codigo: '',
    teste: 'TST-04 Sensor B desconectado',
    certo: 'sem-codigo',
    explicacao:
      'Há projeto e até teste, mas nenhuma função implementa a comparação. O teste deveria estar falhando; se passa, ele testa outra coisa.',
  },
  {
    id: 'REQ-05',
    requisito:
      'Alimentar o watchdog de janela entre 20 ms e 80 ms; fora disso, o chip reinicia com os relés abertos.',
    projeto: 'ARQ-7 Supervisão',
    codigo: 'supervisao.c: sup_alimentar()',
    teste: 'TST-05 Laço travado e laço acelerado',
    certo: 'ok',
    explicacao: 'Completo, e o teste cobre os dois lados da janela: cedo demais e tarde demais.',
  },
  {
    id: '(nenhum)',
    requisito: '',
    projeto: '',
    codigo: 'controle.c: modo_turbo()',
    teste: 'TST-09 Modo turbo aquece em 3 min',
    certo: 'orfao',
    explicacao:
      'Código e teste sem requisito: alguém acrescentou uma função que ninguém pediu e que ninguém analisou do ponto de vista da segurança. Ou se escreve o requisito e se refaz a análise de riscos, ou o código sai.',
  },
];

export function conferirMatriz(respostas: Readonly<Record<string, Diagnostico>>): number {
  return MATRIZ.filter((l) => respostas[l.id] === l.certo).length;
}
