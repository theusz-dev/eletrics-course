/**
 * Lesson 41.9: refactor a single-file firmware into layers, guarded by
 * characterization tests, and publish the before and after as a portfolio
 * project. No hardware risk: low voltage only, and most work runs on the PC.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'refatorar-firmware',
  title: 'Refatorar um firmware espaguete em camadas, com testes',
  summary:
    'Pegue um firmware de arquivo único que funciona, escreva testes de caracterização que gravam o comportamento atual, e leve-o em passos pequenos a camadas (HAL, BSP, drivers, aplicação), com uma máquina de estados explícita e o sensor atrás de uma interface. Publique o antes e o depois, com as métricas e os testes.',
  safety: 'baixa-tensao',
  duration: '10 a 16 horas, em quatro ou cinco sessões',
  tools: [
    'A ferramenta gratuita do fabricante da placa, e um compilador de C para o computador (GCC ou Clang)',
    'CMake, para compilar o mesmo código para a placa e para o computador',
    'Um framework de testes em C, livre e pequeno (Unity é o mais usado em firmware)',
    'Git, com um commit por passo da refatoração',
  ],
  materials: [
    'A placa e a montagem da oficina do módulo 38 (ventoinha) ou do módulo 40 (registrador de dados)',
    'O firmware dessa oficina reescrito de propósito em um único main.c, com globais; ou um projeto antigo seu que tenha crescido sem organização',
  ],
  sections: [
    {
      title: 'Antes de mexer',
      steps: [
        {
          id: 'marco-zero',
          title: 'Marque o ponto de partida',
          text: 'Faça um commit com o firmware como está e meça: linhas em main.c, variáveis globais (o comando nm no .elf mostra os símbolos com B e D), acessos diretos a registradores fora de uma HAL e tamanho do binário. Anote tudo numa tabela no README.',
          measure: {
            what: 'O comportamento na bancada',
            expected:
              'O produto funciona: anote o que ele faz em cada situação (modo, botão, falha do sensor)',
            how: 'Um roteiro de teste manual de dez minutos, que você vai repetir no fim',
          },
        },
        {
          id: 'caracterizacao',
          title: 'Escreva os testes de caracterização',
          text: 'Separe a lógica que não toca hardware (a curva da ventoinha, a conversão do sensor, a decisão do termostato, o parser do console) em funções que recebem valores e devolvem valores. Compile essas funções no computador e escreva testes que chamam com entradas reais e conferem as saídas atuais, mesmo as que parecem erradas.',
          tip: 'Um teste de caracterização não diz o que é certo; diz o que o código faz hoje. Se uma saída parece um defeito, anote e não corrija agora: uma refatoração não muda comportamento.',
          measure: {
            what: 'Os testes no computador',
            expected: 'Todos passam, em menos de um segundo',
            how: 'ctest ou o executável de testes, no terminal',
          },
        },
      ],
    },
    {
      title: 'Passos pequenos',
      steps: [
        {
          id: 'hal',
          title: 'Extraia a HAL',
          text: 'Troque cada acesso a registrador por uma função da HAL (gpio_escrever, adc_ler, pwm_duty). Um periférico por commit. Depois de cada um: testes no computador, gravação na placa e o roteiro manual.',
        },
        {
          id: 'bsp',
          title: 'Crie o BSP',
          text: 'Mova pinos, canais de timer e clock para bsp/placa.c, atrás de bsp.h. Ao fim, nenhum número de pino deve aparecer fora do BSP.',
          measure: {
            what: 'Números de pino fora do BSP',
            expected: 'Zero',
            how: 'Uma busca por GPIO e pelos nomes dos pinos em app/ e drivers/',
          },
        },
        {
          id: 'drivers',
          title: 'Extraia os drivers e ponha o sensor atrás de uma interface',
          text: 'Um driver por chip externo, com status em toda função. A aplicação passa a receber um sensor_t * montado no main.c. Escreva um sensor simulado para os testes da aplicação.',
        },
        {
          id: 'estados',
          title: 'Troque as flags por uma máquina de estados',
          text: 'Desenhe o statechart do comportamento atual (inclusive os casos estranhos que os testes de caracterização mostraram). Implemente com uma função por estado e ações de saída para desligar atuadores.',
          tip: 'Este é o passo em que mais testes falham. Cada falha é uma combinação de flags que a máquina nova trata diferente: decida se é um defeito antigo (e registre) ou um erro da refatoração (e corrija).',
        },
        {
          id: 'log',
          title: 'Acrescente a causa do reset e o log em .noinit',
          text: 'Agora que o código tem lugar para isso, guarde a causa do reset no boot e um log curto numa seção .noinit. Confira provocando um reset pelo watchdog.',
          measure: {
            what: 'O log depois de um reset provocado',
            expected: 'As linhas de antes do reset aparecem, com a causa "watchdog"',
            how: 'Console serial, depois de travar o laço de propósito',
          },
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'depois',
          title: 'Meça o depois',
          text: 'Repita as medidas do marco zero e o roteiro manual. Acrescente: número de testes, cobertura aproximada da lógica e o tempo para rodar os testes.',
        },
        {
          id: 'readme',
          title: 'Conte a história no README',
          items: [
            'A tabela antes e depois: linhas em main.c, globais, registradores fora da HAL, testes, tamanho do binário',
            'O diagrama de blocos em camadas e o statechart, em texto (Mermaid)',
            'Dois ou três ADRs curtos com as decisões que você tomou no caminho',
            'A lista dos comportamentos estranhos que os testes de caracterização revelaram, e o que você decidiu sobre cada um',
            'O histórico de commits, um por passo, como prova do método',
          ],
          tip: '"Refatorei um firmware legado com testes de caracterização" é uma frase que abre conversa em entrevista. Quase toda vaga de firmware envolve código legado.',
        },
      ],
    },
  ],
});
