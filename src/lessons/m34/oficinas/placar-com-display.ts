/**
 * Lesson 34.10: build a scoreboard with a 4-digit common-cathode
 * seven-segment display, multiplexed by a 5 V microcontroller board through
 * four NPN transistors and eight 220 Ω resistors, two buttons and a 16 × 2
 * LCD on an I²C adapter. Values are those of the lesson.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'placar-com-display',
  title: 'Montar um placar com display',
  summary:
    'Monte um placar de dois times com um display de LED de quatro dígitos multiplexado e um LCD de 16 × 2 que mostra os nomes. No fim, meça cada parte para saber o que esperar quando um display falhar.',
  safety: 'baixa-tensao',
  duration: '2 a 3 horas',
  tools: [
    'Multímetro com modo diodo',
    'Computador com o ambiente de programação da placa',
    'Osciloscópio, se tiver (um de entrada para computador serve)',
    'Celular com câmera lenta',
  ],
  materials: [
    'Placa de microcontrolador de 5 V com cabo USB de boa qualidade',
    'Display de LED de 7 segmentos com 4 dígitos, cátodo comum',
    'Oito resistores de 220 Ω e quatro de 1 kΩ',
    'Quatro transistores NPN para 500 mA ou mais (tipo BC337)',
    'Dois botões de toque',
    'LCD de 16 × 2 com adaptador I²C soldado atrás',
    'Protoboard grande e fios de ligação',
  ],
  sections: [
    {
      title: 'O display de LED',
      steps: [
        {
          id: 'pinagem',
          title: 'Descubra a pinagem do display',
          text: [
            'Com o multímetro no modo diodo, ponta preta num pino e vermelha em outro: quando um segmento acende fraquinho, a preta está num comum (cátodo) e a vermelha numa linha de segmento.',
            'Anote qual pino acende cada segmento (a até g e o ponto) e qual pino é o comum de cada dígito. Os displays de 4 dígitos costumam ter 12 pinos: 8 de segmento e 4 de comum.',
          ],
          model: { part: 'seven-segment', props: { digit: '8', dp: true } },
          measure: {
            what: 'Tensão no modo diodo, com um segmento aceso',
            expected:
              'Cerca de 1,8 V num display vermelho, típico. OL num sentido e no outro: segmento aberto, ou os pinos não são de um mesmo dígito.',
          },
        },
        {
          id: 'segmentos',
          title: 'Ligue as oito linhas de segmento',
          items: [
            'Um resistor de 220 Ω de cada pino de saída da placa (D2 a D9) para uma linha de segmento (a, b, c, d, e, f, g e o ponto)',
            'Um resistor em cada linha, nunca um só no comum',
          ],
          tip: 'Com 5 V, 2 V do LED e uns 0,2 V no transistor, cada segmento recebe cerca de 13 mA nos instantes em que está aceso: (5 − 2 − 0,2) / 220.',
        },
        {
          id: 'digitos',
          title: 'Ligue os comuns pelos transistores',
          items: [
            'Coletor de cada transistor no comum de um dígito; emissor no negativo (GND)',
            'Base de cada transistor por um resistor de 1 kΩ aos pinos D10, D11, D12 e D13',
          ],
          tip: 'Com 8. aceso, o comum de um dígito puxa oito segmentos de uma vez, uns 100 mA. Um pino do microcontrolador não aguenta isso; o transistor sim.',
        },
        {
          id: 'varredura',
          title: 'Programe a varredura numa interrupção',
          text: [
            'Use um temporizador que chama uma função a cada 2,5 ms. Em cada chamada: apague os quatro dígitos, escreva os segmentos do próximo dígito, e só então acenda esse dígito.',
            'Com 4 dígitos, cada um volta a cada 10 ms: 100 vezes por segundo, sem cintilação.',
          ],
          warning:
            'Nunca deixe o programa parado com um dígito aceso e o transistor ligado para sempre num teste: com a corrente de pico pensada para 1/4 do tempo, o segmento esquenta.',
        },
        {
          id: 'medir-led',
          title: 'Teste com 8888',
          text: 'Mande o programa mostrar 8888 e depois 1111. Os segmentos acesos precisam ter o mesmo brilho nos dois casos.',
          measure: {
            what: 'Tensão média sobre um resistor de 220 Ω, com o multímetro em CC, mostrando 8888',
            expected:
              'Cerca de 0,7 V: 2,8 V durante 1/4 do tempo. Corrente média de uns 3,2 mA por segmento.',
          },
        },
      ],
    },
    {
      title: 'Os botões e o LCD',
      steps: [
        {
          id: 'botoes',
          title: 'Ligue os botões',
          text: 'Um botão de A0 ao GND e outro de A1 ao GND. No programa, use o resistor de pull-up interno e trate o repique (debounce): cada aperto soma um ponto ao time.',
        },
        {
          id: 'lcd',
          title: 'Ligue o LCD pelo adaptador I²C',
          items: [
            'VCC do adaptador no 5 V, GND no GND',
            'SDA no pino de dados I²C da placa (A4 nas placas mais comuns) e SCL no de relógio (A5)',
          ],
          measure: {
            what: 'Programa que procura endereços I²C',
            expected:
              'Um dispositivo, quase sempre em 0x27 ou 0x3F. Use no programa o endereço que apareceu.',
          },
        },
        {
          id: 'contraste',
          title: 'Ajuste o contraste',
          text: 'Com o programa escrevendo os nomes dos times, gire devagar o trimpot azul do adaptador até o texto ficar nítido, sem os retângulos de fundo.',
          tip: 'Uma fileira de blocos escuros e nenhuma letra quer dizer que o LCD está ligado mas não foi iniciado: confira o endereço e os fios SDA e SCL.',
        },
        {
          id: 'separar',
          title: 'Atualize o LCD só quando o placar mudar',
          text: 'Escrever no LCD pelo I²C leva alguns milissegundos. Escreva só quando um ponto for marcado, e nunca dentro da interrupção da varredura.',
        },
      ],
    },
    {
      title: 'Conferir e guardar',
      steps: [
        {
          id: 'conferir',
          title: 'Anote as medidas de referência',
          items: [
            'Tensão de 5 V na protoboard com 8888 aceso e com tudo apagado',
            'Tensão média sobre um resistor de segmento com 8888',
            'Endereço I²C do LCD',
            'Período da varredura, no osciloscópio, na base de um transistor',
          ],
          tip: 'Filme o placar com o celular em câmera lenta: você vai ver um dígito aceso de cada vez.',
        },
      ],
    },
  ],
});
