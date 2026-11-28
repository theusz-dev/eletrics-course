/**
 * Workshop of lesson 17.2 (`<Workshop id="ligar-escada-com-sensor" />`):
 * wire a staircase light with two three-way switches and a presence sensor
 * in parallel, in the safe order.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'ligar-escada-com-sensor',
  title: 'Ligar a luz da escada com dois paralelos e sensor',
  summary:
    'Desligar e confirmar a ausência de tensão, passar os fios pela lista de material, ligar os dois interruptores paralelos e o sensor em paralelo com eles, e testar as quatro posições e o sensor.',
  safety: 'rede',
  duration: '2 a 4 horas',
  tools: [
    'Multímetro com tensão CA (V~) e continuidade, ou detector de tensão',
    'Uma tomada energizada para testar o instrumento',
    'Chaves de fenda e Phillips com cabo isolado',
    'Alicate de corte e desencapador',
    'Passa-fio (guia) para os eletrodutos',
    'Fita crepe e caneta para etiquetar os fios',
  ],
  materials: [
    'Dois interruptores paralelos (three-way) e, se houver mais pontos, interruptores intermediários',
    'Sensor de presença de 3 fios, de teto ou de parede, para a tensão da rede',
    'Fio de 1,5 mm² nas cores combinadas (fase, neutro azul-claro, terra verde-amarelo, retorno e viajantes de outras cores)',
    'Conectores de alavanca para as emendas',
  ],
  sections: [
    {
      title: 'Desligar e confirmar',
      steps: [
        {
          id: 'desligar',
          title: 'Desligue o disjuntor da iluminação e sinalize',
          text: 'Desligue o disjuntor do circuito (ou o geral, na dúvida), prenda-o com fita e avise quem está em casa.',
        },
        {
          id: 'confirmar',
          title: 'Teste o instrumento e confirme a ausência de tensão',
          text: 'Teste o instrumento numa tomada energizada, meça todos os fios nas caixas dos interruptores e no ponto de luz, e teste o instrumento de novo.',
          measure: {
            what: 'Entre todos os fios das caixas',
            expected: '0 V em todas as combinações',
          },
        },
      ],
    },
    {
      title: 'Passar e ligar os fios',
      steps: [
        {
          id: 'passar',
          title: 'Passe os fios trecho por trecho',
          text: 'Use a lista de material da aula: fase, neutro e terra do quadro até o primeiro interruptor; dois viajantes (mais neutro e terra) entre os interruptores; retorno, neutro e terra até a lâmpada. Etiquete cada ponta.',
        },
        {
          id: 'paralelo-1',
          title: 'Ligue o primeiro interruptor paralelo',
          text: 'A fase vai no borne comum (C, às vezes marcado com uma seta ou cor diferente). Os dois viajantes vão nos bornes 1 e 2.',
        },
        {
          id: 'paralelo-2',
          title: 'Ligue o segundo interruptor paralelo',
          text: 'Os mesmos dois viajantes vão nos bornes 1 e 2 dele. O retorno sai do comum e vai à lâmpada.',
          tip: 'Com intermediários no meio, cada um recebe os dois viajantes que chegam e devolve os dois que saem, nos bornes indicados no corpo dele.',
        },
        {
          id: 'lampada',
          title: 'Ligue a lâmpada',
          text: 'Retorno num borne do soquete, neutro no outro (no soquete de rosca, o neutro vai na rosca, e o retorno no contato do centro). O terra vai à luminária metálica, se houver.',
        },
        {
          id: 'sensor',
          title: 'Ligue o sensor em paralelo',
          text: [
            'No sensor de 3 fios: fase e neutro alimentam o sensor; o fio de carga (às vezes marcado L ou "lâmpada") vai ao mesmo retorno da lâmpada.',
            'Assim, a lâmpada acende pelos interruptores ou pelo sensor, e um não atrapalha o outro.',
          ],
          warning:
            'O fio de carga do sensor nunca vai ao neutro: ligaria a fase direto ao neutro quando o sensor acionasse, um curto.',
        },
      ],
    },
    {
      title: 'Testar',
      steps: [
        {
          id: 'continuidade',
          title: 'Antes de religar, procure curto',
          text: 'Com o disjuntor ainda desligado e a lâmpada fora do soquete, meça a continuidade entre a fase e o neutro no quadro, passando por todas as posições dos interruptores.',
          measure: {
            what: 'Continuidade fase–neutro, em todas as posições',
            expected: 'Sem bip em nenhuma',
          },
        },
        {
          id: 'quatro-posicoes',
          title: 'Religue e teste as quatro posições',
          text: 'Com a lâmpada no lugar e o disjuntor religado, mude um interruptor de cada vez: cada mudança, de qualquer ponto, deve trocar o estado da lâmpada.',
        },
        {
          id: 'testar-sensor',
          title: 'Teste e ajuste o sensor',
          text: 'Com a lâmpada apagada pelos interruptores, passe em frente ao sensor: ela deve acender e apagar sozinha depois do tempo ajustado. Ajuste o tempo e a sensibilidade à luz (fotocélula) nos trimpots do sensor.',
        },
      ],
    },
  ],
});
