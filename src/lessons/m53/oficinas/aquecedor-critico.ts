/**
 * Lesson 53.8: build the safety-critical bench heater (a 12 V power resistor
 * on an aluminium block), inject every fault of the campaign and publish it
 * as a portfolio project. Low voltage only, but the block gets hot.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'aquecedor-critico',
  title: 'Aquecedor de bancada que não pode falhar',
  summary:
    'Monte um aquecedor de 12 V com dois sensores diversos, dois interruptores em série e fusível térmico, escreva o firmware com estado seguro, MISRA C e testes com cobertura, injete oito falhas e publique o projeto com o relatório de cada uma.',
  safety: 'baixa-tensao',
  duration: '8 a 15 horas, em quatro ou cinco sessões',
  tools: [
    'Computador com GCC 14 ou mais novo (Linux, macOS ou WSL no Windows), gcov, gcovr e cppcheck',
    'Git e uma conta no GitHub (gratuita)',
    'A ferramenta de desenvolvimento gratuita da sua placa (STM32CubeIDE, ESP-IDF ou PlatformIO)',
    'Multímetro e, se tiver, um osciloscópio ou analisador lógico barato para medir os tempos',
    'Fonte de bancada de 12 V com limite de corrente (ou uma fonte de 12 V e 2 A com fusível)',
  ],
  materials: [
    'Uma placa com microcontrolador que tenha watchdog de janela (muitos STM32 têm; em outros chips, use o watchdog com um temporizador conferindo o prazo mínimo)',
    'Resistor de potência de 10 Ω e 25 W, com corpo de alumínio, parafusado num bloco ou chapa de alumínio',
    'Pasta térmica e uma base que não queime (placa cerâmica ou azulejo)',
    'NTC de 10 kΩ e resistor de 10 kΩ para o divisor; sensor digital de temperatura DS18B20 (ou parecido) e resistor de 4,7 kΩ',
    'MOSFET de canal N de nível lógico, resistor de 10 kΩ de pull-down no gate',
    'Módulo de relé de 12 V com entrada que fique desligada com o pino solto, ou um segundo MOSFET',
    'Resistor shunt de 0,1 Ω com amplificador, ou um módulo de medição de corrente por I2C',
    'Fusível térmico de 72 °C (ou o valor mais próximo acima de 60 °C que encontrar), preso no bloco',
    'LED vermelho, LED verde, botão, protoboard e fios',
  ],
  sections: [
    {
      title: 'Antes do hardware',
      steps: [
        {
          id: 'repositorio',
          title: 'Crie o repositório com a estrutura do projeto',
          items: [
            'docs/seguranca.md: o perigo, a análise de riscos e a FMEA',
            'docs/requisitos.md: os requisitos REQ-01 a REQ-09 da aula, com as suas mudanças',
            'docs/desvios.md: os desvios do MISRA, começando vazio',
            'src/: controle.c, monitor.c, rele.c, estado.c e supervisao.c, sem nenhuma linha de hardware',
            'placa/: os drivers da sua placa',
            'test/: um arquivo de teste por módulo',
            'tools/matriz.py: o script que lê os identificadores REQ-xx no código e nos testes e gera a matriz',
          ],
        },
        {
          id: 'fmea',
          title: 'Escreva a FMEA',
          text: 'Use a tabela da aula 53.7 como ponto de partida e acrescente as peças da sua montagem: o fusível térmico, o sensor digital, a fonte, o botão. Para cada modo de falha, diga qual requisito o cobre. Se algum não tiver requisito, escreva o requisito.',
        },
        {
          id: 'testes-pc',
          title: 'Escreva os módulos e os testes no computador',
          text: 'Primeiro monitor.c e estado.c, com os testes de cada requisito. Só passe para a placa quando a cobertura de decisões desses módulos estiver em 100 % e o cppcheck estiver limpo.',
          measure: {
            what: 'gcov --conditions src/monitor.c src/estado.c src/rele.c',
            expected:
              'Todas as linhas e todos os ramos executados, e nenhuma condição sem cobertura nos módulos de segurança.',
            how: 'Compile com --coverage -fcondition-coverage e rode os testes antes.',
          },
        },
      ],
    },
    {
      title: 'Montagem',
      steps: [
        {
          id: 'bloco',
          title: 'Monte o bloco aquecido',
          warning:
            'O bloco passa de 70 °C em poucos minutos com o aquecimento ligado direto. Monte sobre a base que não queima e não encoste com a fonte ligada.',
          items: [
            'Parafuse o resistor de potência no bloco de alumínio, com pasta térmica',
            'Prenda o NTC e o sensor digital no bloco, em pontos diferentes, com pasta térmica e fita de alumínio ou uma presilha',
            'Prenda o fusível térmico encostado no bloco',
          ],
        },
        {
          id: 'potencia',
          title: 'Ligue o circuito de potência em série',
          text: 'Do positivo da fonte: fusível térmico, contato do relé, resistor de potência, shunt, MOSFET, negativo. O negativo da fonte de 12 V e o GND da placa são o mesmo ponto.',
          measure: {
            what: 'Resistência entre os dois extremos do circuito de potência, com a fonte desligada e o relé fechado à mão',
            expected: 'Perto de 10 Ω (o resistor de potência), e circuito aberto com o relé solto.',
          },
        },
        {
          id: 'padrao-seguro',
          title: 'Confira o padrão seguro do hardware',
          text: 'Com o microcontrolador em reset (segure o botão de reset) e a fonte de 12 V ligada, o aquecedor tem que ficar desligado: é o pull-down do gate e a entrada do relé.',
          measure: {
            what: 'Tensão sobre o resistor de potência com o microcontrolador em reset',
            expected:
              '0 V. Se houver tensão, o padrão do hardware não é seguro: corrija antes de seguir.',
          },
        },
      ],
    },
    {
      title: 'Na placa',
      steps: [
        {
          id: 'regular',
          title: 'Faça o controle funcionar',
          text: 'Grave o firmware e deixe regular por 10 minutos. Registre a temperatura dos dois sensores a cada segundo pela serial.',
          measure: {
            what: 'Temperatura dos dois sensores depois de 5 min',
            expected:
              'Entre 43 °C e 47 °C (REQ-01), com os dois sensores a menos de 2 °C um do outro.',
          },
        },
        {
          id: 'falhas',
          title: 'Injete as oito falhas, uma por vez',
          items: [
            'Fio rompido: desconecte o NTC',
            'Curto: ponha um jumper sobre o NTC',
            'Sensor descolado: tire o sensor digital do bloco e deixe no ar',
            'MOSFET em curto: jumper entre dreno e fonte, com o comando desligado',
            'Laço travado: um comando de depuração que entra num laço infinito',
            'Laço acelerado: um comando que repete só a alimentação do watchdog',
            'Flash corrompida: grave um firmware com um byte trocado depois do cálculo do CRC',
            'Queda de energia: desligue e religue a placa durante o aquecimento',
          ],
          warning:
            'Fique olhando o bloco e o multímetro durante cada injeção. Se a temperatura passar de 60 °C, desligue a fonte: o firmware tem um defeito a corrigir antes de continuar.',
          measure: {
            what: 'Para cada falha, o tempo entre a injeção e a tensão sobre o resistor cair a zero, e a temperatura máxima',
            expected:
              'Estado seguro em todas, dentro do tempo do requisito, sem passar de 60 °C, e o motivo certo no log.',
            how: 'Um pino de depuração que o firmware liga ao detectar, medido junto com a tensão no resistor.',
          },
        },
        {
          id: 'religar',
          title: 'Confira a saída do estado seguro',
          text: 'Com a falha ainda presente, segure o botão por 3 s: tem que continuar em estado seguro. Tire a falha e segure de novo: ele volta ao autoteste e depois a aquecer.',
        },
        {
          id: 'fusivel',
          title: 'Teste a última barreira (opcional)',
          text: 'Com um firmware de teste que liga o aquecimento direto, sem controle, confira que o fusível térmico abre. Use um fusível reserva: ele não volta.',
          warning:
            'Faça só olhando, com a fonte ao alcance da mão e o limite de corrente ajustado.',
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'relatorio',
          title: 'Escreva o relatório de falhas',
          text: 'Uma tabela com as oito falhas: como foi provocada, o requisito que a cobre, o tempo medido de detecção e de corte, a temperatura máxima e o motivo gravado. Junte uma captura do osciloscópio para a mais rápida e a mais lenta.',
        },
        {
          id: 'readme',
          title: 'Escreva o README como um caso de segurança',
          items: [
            'O que o projeto é, numa frase, e uma foto da montagem',
            'O perigo e a meta de segurança, e um resumo da FMEA',
            'Os requisitos com o link para a matriz de rastreabilidade gerada',
            'A arquitetura: o desenho da máquina de estados e do circuito de potência',
            'As evidências: cobertura, cppcheck limpo, desvios e o relatório de falhas',
            'Os limites: é um projeto de estudo, não um produto certificado',
          ],
        },
        {
          id: 'ci',
          title: 'Automatize as verificações',
          text: 'No CI, compile com -Werror, rode os testes, gere a cobertura, rode o cppcheck com o complemento do MISRA e gere a matriz. Se qualquer requisito ficar sem teste, o CI falha.',
        },
      ],
    },
  ],
});
