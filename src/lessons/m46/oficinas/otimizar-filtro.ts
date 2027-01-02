/**
 * Lesson 46.9: a Q15 FIR filter on a Cortex-M4 board, optimized from -O0 to
 * SIMD with cycle measurements and a bit-exact equivalence test against a
 * reference on the PC, published as a portfolio project. Low voltage only.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'otimizar-filtro',
  title: 'Filtro digital otimizado, medido e provado igual',
  summary:
    'Implemente um filtro FIR em ponto fixo Q15 numa placa com Cortex-M4, meça cada versão com o contador de ciclos, leve o filtro de C ingênuo até SIMD e compare com a CMSIS-DSP. Cada versão só vale se passar num teste de equivalência bit a bit contra uma referência calculada no computador, inclusive nos sinais de pior caso. Publique o código, a tabela de ciclos e os testes.',
  safety: 'baixa-tensao',
  duration: '8 a 12 horas, em três ou quatro sessões',
  tools: [
    'Computador com o compilador arm-none-eabi-gcc, gratuito, e o ambiente do módulo 38',
    'Python 3 com NumPy, para gerar os coeficientes, os sinais de teste e a referência',
    'Depurador da placa (ST-Link, J-Link ou CMSIS-DAP) e um terminal serial',
    'Osciloscópio ou analisador lógico, para medir o tempo por um pino',
    'Git e uma conta no GitHub',
  ],
  materials: [
    'Placa de desenvolvimento com Cortex-M4 ou M7 com FPU e SIMD (uma Nucleo ou Discovery com STM32F4, por exemplo); a mesma do módulo 38 serve',
    'Cabo USB',
    'Opcional: um potenciômetro ou um gerador de sinais de até 3,3 V no ADC, para filtrar um sinal real',
  ],
  sections: [
    {
      title: 'Referência e testes',
      steps: [
        {
          id: 'coeficientes',
          title: 'Gere os coeficientes e a referência no computador',
          text: 'Em Python, projete um passa-baixas de 32 coeficientes (janela de Hamming, corte em um quarto da frequência de amostragem), converta para Q15 com arredondamento e grave um .h com o vetor. Escreva em Python uma função de referência que faz exatamente o que o firmware deve fazer: produto de 16 por 16 bits, acumulador de 64 bits, arredondamento, deslocamento de 15 e saturação em 16 bits.',
          tip: 'A referência não é o filtro em ponto flutuante. Ela é o mesmo algoritmo em inteiros, para a comparação poder ser bit a bit.',
        },
        {
          id: 'sinais',
          title: 'Monte os sinais de teste',
          text: 'Gere 50 blocos de ruído aleatório em toda a escala, um bloco constante em 32767, um em −32768, um degrau e o sinal de pior caso: cada amostra com o sinal do coeficiente que vai encontrar, em escala cheia. Grave as entradas e as saídas esperadas num arquivo, e um .h com um subconjunto que caiba na flash.',
          items: [
            'Confira com a referência que o pior caso leva o acumulador perto do máximo teórico',
            'Use uma semente fixa no gerador aleatório, para o teste ser reprodutível',
          ],
        },
        {
          id: 'teste-no-pc',
          title: 'Rode o primeiro teste de equivalência no computador',
          text: 'Compile o filtro em C para o computador (gcc comum) e compare com a referência em todos os sinais. Só passe para a placa quando der zero diferenças. Este teste vira o seu teste de unidade no CI.',
        },
      ],
    },
    {
      title: 'Medir na placa',
      steps: [
        {
          id: 'dwt',
          title: 'Ligue o contador de ciclos e um pino de medição',
          text: 'Habilite TRCENA no DEMCR e CYCCNTENA no DWT_CTRL. Escreva uma macro que lê o CYCCNT antes e depois de filtrar um bloco de 64 amostras, e que também liga e desliga um pino.',
          measure: {
            what: 'Tempo de um bloco vazio (só a medição)',
            expected: 'Poucos ciclos, sempre o mesmo valor',
            how: 'Meça sem chamar o filtro e desconte esse valor das próximas medições',
          },
        },
        {
          id: 'versao-o0',
          title: 'Meça o C ingênuo com -O0',
          text: 'Rode o filtro da aula 7 compilado com -O0. Mande pela serial os ciclos por amostra (ciclos do bloco dividido por 64) e o resultado do teste de equivalência contra o subconjunto na flash.',
          measure: {
            what: 'Ciclos por amostra, 32 coeficientes, -O0',
            expected: 'Algumas centenas; o simulador da aula 7 estima 478',
            how: 'Média e máximo de 1.000 blocos, com interrupções desligadas durante a medição',
          },
          warning:
            'Com a flash a muitos MHz, ligue o acelerador de busca e a cache de instruções antes de medir, como o produto faria. Sem eles, os números ficam até seis vezes piores.',
        },
        {
          id: 'versao-o2',
          title: 'Repita com -O2 e leia o assembly',
          text: 'Compile com -O2 e meça. Abra a desmontagem do laço (objdump -d -S) e conte as instruções por coeficiente. Veja se o compilador usou smlabb ou smlal.',
          measure: {
            what: 'Ciclos por amostra com -O2',
            expected: 'Da ordem de 200; o simulador estima 208',
            how: 'Mesma medição do passo anterior',
          },
        },
      ],
    },
    {
      title: 'Otimizar sem mudar o resultado',
      steps: [
        {
          id: 'desenrolar',
          title: 'Desenrole por 4 e trate a sobra',
          text: 'Reescreva o laço com quatro produtos por volta e um laço final para os coeficientes que sobram quando o número não é múltiplo de 4. Teste com 32 e com 30 coeficientes.',
          tip: 'Rode o teste com 30 coeficientes sem o laço final, de propósito, e veja a equivalência falhar. É o defeito que a aula 9 mostra no simulador.',
        },
        {
          id: 'simd',
          title: 'Use SIMD com __SMLALD',
          text: 'Leia duas amostras e dois coeficientes de uma vez, como uint32_t, e use __SMLALD do CMSIS para acumular dois produtos em 64 bits por instrução. Atenção à ordem: as amostras estão ao contrário dos coeficientes. Guarde as amostras num buffer em ordem crescente de tempo, ou inverta os coeficientes.',
          measure: {
            what: 'Ciclos por amostra com SIMD',
            expected: 'Perto de 2 ciclos por coeficiente; o simulador estima 76 para 32',
            how: 'Mesma medição, e o teste de equivalência tem de dar zero diferenças',
          },
        },
        {
          id: 'atalhos',
          title: 'Provoque os três atalhos e registre a falha',
          text: 'Faça três variantes: acumulador de 32 bits com __SMLAD, sem saturação no fim e desenrolado sem a sobra. Rode o teste nas três e registre quantas amostras ficaram erradas e em qual sinal. Depois, troque os coeficientes pelos de um filtro com ganho 4 e repita o de 32 bits.',
          items: [
            'Com o passa-baixas de ganho 1, o acumulador de 32 bits costuma passar: anote a margem',
            'Com ganho 4, ele estoura no sinal de pior caso',
            'Sem saturação, só os sinais em escala cheia falham',
          ],
        },
        {
          id: 'cmsis',
          title: 'Compare com a CMSIS-DSP',
          text: 'Use arm_fir_q15 e arm_fir_fast_q15 da CMSIS-DSP no mesmo teste. Leia a documentação: a versão rápida acumula em 32 bits e avisa das condições em que pode estourar. Meça e confira a equivalência.',
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'tabela',
          title: 'Monte a tabela de resultados',
          text: 'Para cada versão: ciclos por amostra medidos e estimados, fração da CPU a 48 kHz no seu clock, tamanho do código (arm-none-eabi-size) e resultado do teste de equivalência. Inclua as três variantes que falharam.',
        },
        {
          id: 'ci',
          title: 'Ponha o teste no CI',
          text: 'Configure uma ação do GitHub que compila o filtro para o computador e roda o teste de equivalência a cada push, e outra que compila o firmware com arm-none-eabi-gcc e falha se houver aviso.',
        },
        {
          id: 'readme',
          title: 'Escreva o README',
          text: 'Explique o filtro, o formato Q15, as versões, a tabela, como rodar os testes e o que você aprendeu com os atalhos que falharam. Um gráfico com a resposta em frequência e o sinal filtrado de verdade, pelo ADC, fecha bem o projeto.',
          tip: 'Em entrevista, o detalhe que mais chama atenção não é a versão mais rápida, e sim o teste que provou que ela dá o mesmo resultado.',
        },
      ],
    },
  ],
});
