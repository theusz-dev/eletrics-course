/**
 * Lesson 38.10: a 4-pin PC fan controlled by temperature, written on the
 * registers of a Cortex-M board, and published as a portfolio project.
 * Low voltage only: the fan runs from a 12 V bench supply or adapter.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'controle-de-ventoinha',
  title: 'Controle de ventoinha por registradores, da bancada ao portfólio',
  summary:
    'Leia a temperatura no ADC com timer e DMA, gere PWM de 25 kHz para uma ventoinha de 4 fios, meça o rpm por captura de entrada, troque de modo por um botão com interrupção e publique tudo como projeto de portfólio, sem usar a HAL.',
  safety: 'baixa-tensao',
  duration: '8 a 12 horas, em três ou quatro sessões',
  tools: [
    'Computador com a ferramenta gratuita do fabricante da placa (STM32CubeIDE ou VS Code com a extensão do fabricante) e o depurador da placa',
    'Multímetro',
    'Osciloscópio ou analisador lógico barato de 8 canais (ajuda muito; dá para fazer sem)',
    'Git e uma conta no GitHub',
  ],
  materials: [
    'Placa de estudo com Cortex-M4 e depurador embutido (por exemplo, uma Nucleo com STM32F4 ou F401)',
    'Ventoinha de computador de 4 fios, 12 V, 80 a 120 mm',
    'Fonte ou adaptador de 12 V, 1 A, com plugue P4 e um borne para ligar o plugue',
    'Sensor de temperatura analógico (LM35, TMP36 ou um termistor NTC de 10 kΩ com resistor de 10 kΩ)',
    'Resistor de 10 kΩ para o pull-up do tacômetro e um capacitor de 100 nF para o pino do ADC',
    'Um botão, protoboard e jumpers',
  ],
  sections: [
    {
      title: 'Montagem',
      steps: [
        {
          id: 'fios',
          title: 'Conheça os quatro fios da ventoinha',
          text: 'No conector padrão de 4 fios: preto é o GND, amarelo é o +12 V, verde é o tacômetro (saída open-drain, 2 pulsos por volta) e azul é a entrada de PWM (aceita 3,3 V, 25 kHz). Confirme no datasheet do seu modelo; algumas marcas mudam as cores.',
          warning:
            'O +12 V nunca pode encostar num pino do microcontrolador. Confira cada fio com o multímetro antes de ligar a fonte.',
        },
        {
          id: 'ligacao',
          title: 'Ligue tudo',
          items: [
            'GND da fonte de 12 V ligado ao GND da placa: sem GND comum, o PWM e o tacômetro não funcionam',
            'PWM (azul) direto no pino do canal do timer (por exemplo PA5, TIM2_CH1)',
            'Tacômetro (verde) num pino de captura de outro timer, com pull-up de 10 kΩ para o 3,3 V da placa (nunca para o 12 V)',
            'Sensor de temperatura no 3,3 V, no GND e num pino do ADC, com o capacitor de 100 nF do pino ao GND',
            'Botão entre um pino e o GND (o pull-up interno resolve)',
          ],
          measure: {
            what: 'Tensão no pino do tacômetro com a ventoinha parada',
            expected: 'Perto de 3,3 V ou perto de 0 V, nunca acima de 3,6 V',
            how: 'Multímetro entre o pino e o GND, com a fonte de 12 V ligada',
          },
        },
      ],
    },
    {
      title: 'Firmware, periférico por periférico',
      steps: [
        {
          id: 'projeto',
          title: 'Crie o projeto sem a HAL',
          text: 'Crie um projeto vazio para o seu chip, só com o startup, o linker script e os cabeçalhos CMSIS do fabricante. Organize em drivers pequenos: clock.c, gpio.c, pwm.c, tacometro.c, adc.c, botao.c e main.c, cada um com seu .h.',
          tip: 'Comece cada driver com um comentário que cite a seção do manual de referência que ele segue. Quem revisar o código agradece.',
        },
        {
          id: 'clock',
          title: 'Clock e tick',
          text: 'Configure o PLL para a frequência da sua placa (aula 38.4), com os ciclos de espera da flash antes da troca, e o SysTick para 1 ms. Pisque um LED a 1 Hz medindo o tempo com subtração sem sinal.',
          measure: {
            what: 'Período do LED',
            expected: '1 s, com erro menor que 0,1 %',
            how: 'Cronômetro em 60 piscadas, ou osciloscópio',
          },
        },
        {
          id: 'pwm',
          title: 'PWM de 25 kHz',
          text: 'Calcule PSC e ARR para 25 kHz com a maior resolução, no clock do timer (lembre do dobro quando o divisor do APB não é 1). Ligue a pré-carga e mude o duty com uma função pwm_duty(percentual).',
          measure: {
            what: 'Sinal no fio azul',
            expected: 'Período de 40 µs; largura do pulso proporcional ao duty',
            how: 'Osciloscópio ou analisador lógico',
          },
        },
        {
          id: 'tacometro',
          title: 'Tacômetro por captura',
          text: 'Configure a captura na borda de descida, com um prescaler que dê pelo menos 1.000 tiques por período a 3.000 rpm e não estoure a 300 rpm. Calcule rpm = 30 × f_tique ÷ período. Se não chegar borda em 500 ms, rpm = 0.',
          measure: {
            what: 'rpm com duty de 100 %',
            expected: 'Perto do valor nominal do datasheet da ventoinha',
            how: 'Compare com um tacômetro óptico, se tiver, ou com o datasheet',
          },
        },
        {
          id: 'adc',
          title: 'Temperatura com timer e DMA',
          text: 'Dispare o ADC a 100 Hz por um timer, com DMA circular em 32 amostras, e faça a média de cada metade do buffer. Escolha o tempo de amostragem pela impedância do sensor (aula 38.8).',
          measure: {
            what: 'Temperatura mostrada',
            expected: 'A menos de 1 °C de um termômetro ao lado',
            how: 'Mande a leitura pela serial uma vez por segundo',
          },
        },
        {
          id: 'botao',
          title: 'Botão por interrupção, com debounce',
          text: 'A ISR do EXTI só guarda o instante (em ms) e avisa o main. O main ignora bordas a menos de 30 ms da anterior e troca entre automático e máximo.',
        },
        {
          id: 'controle',
          title: 'A curva de controle',
          text: 'Abaixo de 25 °C, 20 %. Acima de 45 °C, 100 %. Entre as duas, uma reta. Acrescente uma histerese de 1 °C para a ventoinha não ficar mudando de velocidade com o ruído da leitura. Mande uma linha de estado pela serial a cada segundo, como T=31,2C PWM=44% RPM=1350 MODO=AUTO.',
        },
        {
          id: 'protecoes',
          title: 'Proteções de produto',
          items: [
            'Watchdog independente de 1 s, alimentado no laço principal (aula 38.9)',
            'Causa do reset lida no boot e mandada pela serial',
            'Se o rpm ficar em 0 com duty acima de 30 % por 3 s, avise "ventoinha travada" e pisque um LED',
            'Se a leitura de temperatura sair da faixa do sensor, vá para 100 % (falha segura)',
          ],
        },
      ],
    },
    {
      title: 'Teste os sete defeitos',
      steps: [
        {
          id: 'defeitos',
          title: 'Quebre de propósito',
          text: 'Para cada defeito da bancada simulada da aula, crie uma versão quebrada do seu firmware, confirme o sintoma na placa real e anote no README como diagnosticou. É o tipo de história que se conta numa entrevista.',
          items: [
            'Sem o clock do timer no RCC',
            'PSC cem vezes maior',
            'Sem a divisão por 2 pulsos por volta',
            'Tempo de amostragem mínimo (com o capacitor de 100 nF retirado)',
            'Botão sem debounce',
            'Variável do tacômetro sem volatile, compilado com -O2',
            'Modo de PWM trocado',
          ],
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'readme',
          title: 'Escreva o README',
          items: [
            'Uma frase sobre o projeto, uma foto da montagem e um vídeo curto da ventoinha acelerando com o soprador',
            'O esquema de ligação (pode ser desenhado no KiCad, como no módulo de placas)',
            'Os cálculos: PSC e ARR do PWM, prescaler da captura, tempo de amostragem, tempo do watchdog',
            'Uma captura do osciloscópio ou do analisador lógico mostrando o PWM e o tacômetro',
            'A tabela dos sete defeitos, com sintoma e diagnóstico',
            'Por que sem HAL: o que você aprendeu e quando usaria a HAL num projeto real',
          ],
        },
        {
          id: 'medidas',
          title: 'Registre o uso de recursos',
          text: 'Ponha no README o tamanho do firmware (text, data e bss), o uso de CPU medido com um pino que sobe na ISR e desce ao sair, e a corrente da placa. Números mostram que você mediu, e não só fez funcionar.',
        },
      ],
    },
  ],
});
