/**
 * Lesson 53.3: a short function with six MISRA C violations for the student
 * to find. Rule numbers follow MISRA C:2012, the numbering kept by the later
 * editions; the texts are paraphrases, not quotes of the guideline.
 */

export type Categoria = 'obrigatória' | 'requerida' | 'recomendada';

export interface Violacao {
  linha: number;
  regra: string;
  categoria: Categoria;
  resumo: string;
  porque: string;
}

export const CODIGO = `#include <stdint.h>
#include <stdlib.h>

#define AO_QUADRADO(x) x * x

extern int32_t adc_ler(uint8_t canal);

int32_t energia_media(uint8_t canal, uint16_t n)
{
    int32_t soma;
    int32_t media = -1;
    int32_t *copia = malloc(n * sizeof(int32_t));

    for (uint16_t i = 0U; i < n; i++)
        soma += AO_QUADRADO(adc_ler(canal));

    if (n)
    {
        media = soma / n;
    }
    return media;
}`;

export const CORRIGIDO = `#include <stdint.h>

#define AO_QUADRADO(x) ((x) * (x))

extern int32_t adc_ler(uint8_t canal);

int32_t energia_media(uint8_t canal, uint16_t n)
{
    int32_t soma = 0;
    int32_t media = -1;

    for (uint16_t i = 0U; i < n; i++)
    {
        int32_t v = adc_ler(canal);
        soma += AO_QUADRADO(v);
    }

    if (n > 0U)
    {
        media = soma / (int32_t)n;
    }
    return media;
}`;

export const VIOLACOES: Violacao[] = [
  {
    linha: 4,
    regra: 'Regra 20.7',
    categoria: 'requerida',
    resumo: 'Parâmetro de macro sem parênteses',
    porque:
      'AO_QUADRADO(a + 1) vira a + 1 * a + 1. E aqui o argumento é uma chamada de função: a macro chama adc_ler duas vezes e multiplica duas leituras diferentes.',
  },
  {
    linha: 10,
    regra: 'Regra 9.1',
    categoria: 'obrigatória',
    resumo: 'Variável lida antes de receber valor',
    porque:
      'soma começa com o que estiver na pilha e o laço soma em cima. É comportamento indefinido (aula 37.10). Conserto: int32_t soma = 0;',
  },
  {
    linha: 12,
    regra: 'Regra 21.3',
    categoria: 'requerida',
    resumo: 'Alocação dinâmica com malloc',
    porque:
      'O heap pode faltar ou fragmentar depois de dias ligado, e o tempo de malloc não é previsível. Aqui, ainda por cima, a memória nunca é liberada: cada chamada vaza n × 4 bytes.',
  },
  {
    linha: 15,
    regra: 'Regra 15.6',
    categoria: 'requerida',
    resumo: 'Corpo do laço sem chaves',
    porque:
      'Quem acrescentar uma segunda linha indentada vai achar que ela está dentro do laço. Com chaves sempre, esse erro não existe.',
  },
  {
    linha: 17,
    regra: 'Regra 14.4',
    categoria: 'requerida',
    resumo: 'Condição que não é booleana',
    porque:
      'if (n) testa um número como se fosse verdadeiro ou falso. Escreva a comparação: if (n > 0U).',
  },
  {
    linha: 19,
    regra: 'Regra 10.4',
    categoria: 'requerida',
    resumo: 'Conta entre tipos de categorias diferentes',
    porque:
      'soma tem sinal e n não tem. A conversão implícita funciona aqui por acaso; com um uint32_t, o valor negativo viraria um número enorme. Converta de forma explícita e consciente.',
  },
];

export interface Conferencia {
  achadas: Violacao[];
  faltando: Violacao[];
  /** Lines marked that have no violation. */
  alarmesFalsos: number[];
}

export function conferir(marcadas: ReadonlySet<number>): Conferencia {
  const achadas = VIOLACOES.filter((v) => marcadas.has(v.linha));
  const faltando = VIOLACOES.filter((v) => !marcadas.has(v.linha));
  const alarmesFalsos = [...marcadas]
    .filter((l) => !VIOLACOES.some((v) => v.linha === l))
    .sort((a, b) => a - b);
  return { achadas, faltando, alarmesFalsos };
}

/** Why a suspicious-looking line is fine, for the false alarms. */
export const LINHAS_CERTAS: Record<number, string> = {
  6: 'Declaração com protótipo completo e tipos de tamanho fixo: é o que o MISRA pede.',
  8: 'Tipos de tamanho fixo e sem sinal para contagem: tudo certo.',
  11: 'Inicializada na declaração, com um valor que indica "sem média".',
  14: 'O contador é do mesmo tipo de n, começa com 0U e o laço tem limite claro.',
  21: 'Um único ponto de saída, no fim da função, como recomenda a regra 15.5.',
};
