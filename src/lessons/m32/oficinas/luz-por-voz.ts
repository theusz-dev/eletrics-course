/**
 * Lesson 32.10: build a voice-controlled light, from the microphone to the
 * model on the chip: an ESP32-S3 board, an I2S MEMS microphone, a 12 V LED
 * strip through a logic-level MOSFET. Low voltage only. Values are those of
 * the lesson.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'luz-por-voz',
  title: 'Montar uma luz que obedece à voz',
  summary:
    'Ligue um microfone digital a uma placa ESP32-S3, grave os seus próprios exemplos, treine um modelo pequeno, converta para inteiros de 8 bits, carregue na placa e acenda uma fita de LED de 12 V com "liga" e "desliga", sem internet.',
  safety: 'baixa-tensao',
  duration: '4 a 6 horas, em duas ou três sessões',
  tools: [
    'Computador com a IDE do Arduino ou o ESP-IDF, e uma ferramenta gratuita de treino (por exemplo, um caderno Python com TensorFlow)',
    'Cabo USB de dados (não só de carga)',
    'Multímetro',
    'Osciloscópio, se tiver (um de entrada para celular serve para ver o 3,3 V)',
    'Ferro de solda, solda, alicate de corte e descascador',
  ],
  materials: [
    'Placa de desenvolvimento ESP32-S3 com PSRAM',
    'Módulo de microfone MEMS digital I2S (saída I2S, alimentação de 3,3 V)',
    'Protoboard e jumpers macho-fêmea',
    'MOSFET canal N de nível lógico (que conduz bem com 3,3 V no gate), resistor de 100 Ω e resistor de 100 kΩ',
    'Fita de LED de 12 V, de até 1 m, e uma fonte de 12 V com folga (2 A para 1 m de fita é bastante)',
    'Módulo regulador de 12 V para 5 V (ou alimentar a placa pelo USB)',
    'Capacitor eletrolítico de 470 µF a 1.000 µF, 16 V ou mais',
    'LED com resistor de 330 Ω, para testar antes da fita',
  ],
  sections: [
    {
      title: 'O microfone',
      steps: [
        {
          id: 'ligar-microfone',
          title: 'Ligue o microfone I2S',
          items: [
            'VDD do microfone no 3,3 V da placa (nunca no 5 V) e GND no GND',
            'SCK (relógio dos bits, às vezes BCLK) num pino livre da placa',
            'WS (seleção do canal, às vezes LRCL) em outro pino livre',
            'SD (os dados) num terceiro pino; anote os três números para o programa',
            'L/R no GND: o microfone fala no canal esquerdo',
          ],
          model: { part: 'mems-microphone' },
          tip: 'O furinho do som fica na placa do microfone, às vezes embaixo dela. Não cubra com cola nem fita.',
        },
        {
          id: 'testar-microfone',
          title: 'Veja o som chegando',
          text: 'Carregue um programa de exemplo que lê o I2S a 16.000 amostras por segundo e manda os valores para o plotter serial. Fale perto do microfone.',
          measure: {
            what: 'Amplitude da voz no plotter serial, falando normal a 50 cm',
            expected:
              'A voz deve ocupar perto de metade da escala, típico. Se encostar no limite e achatar, diminua o ganho digital no programa; se mal aparecer, aumente.',
          },
        },
      ],
    },
    {
      title: 'Os dados e o modelo',
      steps: [
        {
          id: 'gravar',
          title: 'Grave os exemplos com a própria placa',
          items: [
            'Quatro classes: "liga", "desliga", "ruído" (a casa sem ninguém falar, TV, ventilador, cozinha) e "outras palavras"',
            'Pelo menos 50 exemplos de 1 s de cada palavra, de pelo menos quatro pessoas diferentes',
            'Pelo menos 20 minutos de ruído, gravados nos cômodos onde a luz vai ficar',
            'Gravar com a placa e o microfone de verdade, a 16.000 amostras por segundo e com o mesmo ganho do programa final',
          ],
          warning:
            'Peça licença antes de gravar a voz de alguém e explique para que é. Guarde as gravações só no seu computador e apague o que não for usar.',
        },
        {
          id: 'separar',
          title: 'Separe o teste antes de treinar',
          text: 'Deixe de fora do treino todas as gravações de uma das pessoas e uns 20 % do ruído. Esse é o teste: o modelo nunca pode ver esses arquivos.',
          tip: 'Separar por pessoa, e não por arquivo, é o que mostra se o modelo aprendeu a palavra ou a voz de quem gravou.',
        },
        {
          id: 'treinar',
          title: 'Treine um modelo pequeno',
          text: [
            'Transforme cada segundo em 49 quadros de 40 faixas (o espectrograma da aula 32.6) e treine uma rede convolucional pequena, de uns 20 mil a 60 mil parâmetros.',
            'Acrescente variações aos exemplos de treino: ruído de fundo misturado, volume mais alto e mais baixo, um pequeno deslocamento no tempo.',
          ],
          measure: {
            what: 'Acerto no treino e no teste',
            expected:
              'Acima de 90 % nos dois, com menos de 5 pontos de diferença, típico. Diferença grande é sobreajuste: mais dados ou um modelo menor.',
          },
        },
        {
          id: 'converter',
          title: 'Converta para inteiros de 8 bits',
          text: 'Converta o modelo para o formato do TensorFlow Lite com quantização int8 completa, usando umas cem gravações do treino como amostra representativa. Depois, transforme o arquivo num vetor em C para incluir no programa.',
          measure: {
            what: 'Tamanho do modelo convertido e acerto no teste depois da conversão',
            expected:
              'Cerca de um quarto do tamanho original, e o acerto cai menos de 1 ponto, típico.',
          },
        },
      ],
    },
    {
      title: 'Na placa',
      steps: [
        {
          id: 'carregar',
          title: 'Carregue e meça',
          text: 'Monte o programa com o modelo, a mesma preparação do áudio usada no treino e uma memória de trabalho (arena) com folga. Abra o monitor serial.',
          measure: {
            what: 'Mensagens do monitor serial e tempo de cada inferência',
            expected:
              'O modelo carrega sem erro de alocação e cada inferência leva algumas dezenas de milissegundos ou menos, típico.',
          },
        },
        {
          id: 'limiar',
          title: 'Ajuste o limiar e a confirmação',
          text: 'Comece com limiar de 0,6 e exija a palavra em duas janelas seguidas. Deixe a TV ligada uma hora e conte as ativações falsas; depois peça a outras pessoas que digam "liga" dez vezes cada.',
          tip: 'Teste com a TV e o ventilador ligados. É assim que a luz vai viver.',
        },
        {
          id: 'mosfet',
          title: 'Acenda primeiro um LED, depois a fita',
          items: [
            'Teste com um LED e resistor de 330 Ω num pino de saída',
            'Para a fita: pino da placa → 100 Ω → gate do MOSFET; 100 kΩ do gate ao GND',
            'Source do MOSFET no GND da fonte de 12 V; dreno no negativo da fita; positivo da fita no +12 V',
            'GND da placa ligado ao GND da fonte de 12 V; capacitor de 470 µF a 1.000 µF perto da entrada da placa',
          ],
          warning:
            'Este projeto fica todo em 12 V. Para comandar uma lâmpada da rede, use um relé ou um módulo pronto e certificado, ligado como na aula de automação residencial, com o circuito desligado no disjuntor.',
        },
        {
          id: 'conferir-fonte',
          title: 'Confira a alimentação com a fita acendendo',
          measure: {
            what: 'Tensão no pino de 3,3 V da placa no instante em que a fita acende',
            expected:
              '3,3 V firme, típico. Se cair perto de 2,7 V, a placa reinicia: use uma fonte com mais folga, fios separados para a fita e o capacitor perto da placa.',
          },
        },
      ],
    },
  ],
});
