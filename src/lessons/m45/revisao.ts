/**
 * Lesson 45.4: a firmware pull request with four problems for the student to
 * find in review. Each line of the diff may point to a problem (several lines
 * can show the same one) or carry a note saying why it is fine. Pure; tested
 * in m45.test.ts.
 */

export type Tipo = 'arquivo' | 'trecho' | 'igual' | 'mais' | 'menos';

export interface LinhaDoDiff {
  tipo: Tipo;
  texto: string;
  /** Id of the problem this line shows. */
  problema?: string;
  /** Why the line is fine, when a reviewer might suspect it. */
  nota?: string;
}

export interface Problema {
  id: string;
  titulo: string;
  /** The review comment a senior engineer would write. */
  comentario: string;
}

export const PROBLEMAS: Problema[] = [
  {
    id: 'limite',
    titulo: 'Escrita no vetor sem limite',
    comentario:
      'n_amostras nunca volta a zero: na 17ª interrupção isto escreve fora de amostras[] e corrompe a RAM. Use o índice módulo N_AMOSTRAS (buffer circular) ou pare de gravar quando encher.',
  },
  {
    id: 'printf-na-isr',
    titulo: 'printf dentro da interrupção',
    comentario:
      'printf é lento (formata e espera a serial) e não é seguro dentro de uma ISR. Com o ADC rápido, as interrupções vão se acumular. Sinalize com uma flag e imprima no laço principal, se precisar.',
  },
  {
    id: 'volatile',
    titulo: 'Flag compartilhada sem volatile',
    comentario:
      'leitura_pronta é escrita na ISR e lida no laço: sem volatile, com -O2 o compilador pode ler uma vez só e o while nunca sai (aula 37.6).',
  },
  {
    id: 'werror',
    titulo: 'O CI deixou de tratar aviso como erro',
    comentario:
      'Tirar o -Werror para o build passar esconde o aviso em vez de corrigir. Qual aviso apareceu? Vamos corrigir a causa e manter o -Werror.',
  },
];

export const DIFF: LinhaDoDiff[] = [
  { tipo: 'arquivo', texto: 'src/sensor.c' },
  { tipo: 'trecho', texto: '@@ -1,3 +1,27 @@' },
  { tipo: 'igual', texto: '#include "sensor.h"' },
  { tipo: 'igual', texto: '#include "adc.h"' },
  {
    tipo: 'mais',
    texto: '#include <stdio.h>',
    nota: 'Incluir stdio.h não é o problema em si; o uso do printf, mais abaixo, é.',
  },
  { tipo: 'mais', texto: '' },
  {
    tipo: 'mais',
    texto: '#define N_AMOSTRAS 16u',
    nota: 'Constante com nome e sufixo u: é assim que se faz.',
  },
  { tipo: 'mais', texto: '' },
  {
    tipo: 'mais',
    texto: 'static uint16_t amostras[N_AMOSTRAS];',
    nota: 'O tipo cabe a leitura de 12 bits do ADC, e static deixa o vetor privado ao arquivo.',
  },
  {
    tipo: 'mais',
    texto: 'static uint32_t n_amostras = 0;',
    nota: 'A declaração está certa; o problema é como o índice é usado na ISR.',
  },
  { tipo: 'mais', texto: 'static bool leitura_pronta = false;', problema: 'volatile' },
  { tipo: 'mais', texto: '' },
  { tipo: 'mais', texto: 'void ADC_IRQHandler(void) {' },
  {
    tipo: 'mais',
    texto: '    uint16_t adc = ADC1->DR;',
    nota: 'Ler o registrador de dados é o certo, e ainda limpa o pedido de interrupção.',
  },
  { tipo: 'mais', texto: '    amostras[n_amostras++] = adc;', problema: 'limite' },
  { tipo: 'mais', texto: '    printf("adc=%u\\n", adc);', problema: 'printf-na-isr' },
  { tipo: 'mais', texto: '    leitura_pronta = true;' },
  { tipo: 'mais', texto: '}' },
  { tipo: 'mais', texto: '' },
  { tipo: 'mais', texto: 'uint16_t sensor_media(void) {' },
  { tipo: 'mais', texto: '    while (!leitura_pronta) { }', problema: 'volatile' },
  { tipo: 'mais', texto: '    leitura_pronta = false;' },
  { tipo: 'mais', texto: '    uint32_t soma = 0;', nota: 'uint32_t cabe 16 × 4.095 com folga.' },
  {
    tipo: 'mais',
    texto: '    for (uint32_t i = 0; i < N_AMOSTRAS; i++) {',
    nota: 'Limite com < e a constante: certo.',
  },
  { tipo: 'mais', texto: '        soma += amostras[i];' },
  { tipo: 'mais', texto: '    }' },
  {
    tipo: 'mais',
    texto: '    return (uint16_t)(soma / N_AMOSTRAS);',
    nota: 'A média de valores de 12 bits cabe em 16 bits; o cast é explícito e seguro.',
  },
  { tipo: 'mais', texto: '}' },
  { tipo: 'arquivo', texto: '.github/workflows/ci.yml' },
  { tipo: 'trecho', texto: '@@ -14,6 +14,6 @@' },
  { tipo: 'igual', texto: '      - name: Compilar' },
  { tipo: 'menos', texto: '        run: make CFLAGS="-Wall -Wextra -Werror"', problema: 'werror' },
  { tipo: 'mais', texto: '        run: make CFLAGS="-Wall -Wextra"', problema: 'werror' },
  { tipo: 'igual', texto: '      - name: Testes' },
  { tipo: 'igual', texto: '        run: make test' },
];

/** Lines the student can click (code, not headers or blank lines). */
export function clicavel(l: LinhaDoDiff): boolean {
  return l.tipo !== 'arquivo' && l.tipo !== 'trecho' && l.texto.trim() !== '';
}

export interface Avaliacao {
  /** Problem ids found, in the order of PROBLEMAS. */
  encontrados: string[];
  /** Lines marked that show no problem. */
  falsos: number;
}

export function avaliar(marcadas: ReadonlySet<number>): Avaliacao {
  const achados = new Set<string>();
  let falsos = 0;
  for (const i of marcadas) {
    const l = DIFF[i];
    if (!l || !clicavel(l)) continue;
    if (l.problema) achados.add(l.problema);
    else falsos++;
  }
  return { encontrados: PROBLEMAS.map((p) => p.id).filter((id) => achados.has(id)), falsos };
}
