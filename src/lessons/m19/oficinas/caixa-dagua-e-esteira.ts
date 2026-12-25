/*
 * Workshop of lesson 19.10 (`<Workshop id="caixa-dagua-e-esteira" />`): take a
 * small PLC program from paper to test on a bench, without mains on the loads.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'caixa-dagua-e-esteira',
  title: 'Do diagrama ao teste na bancada',
  summary:
    'Listar entradas e saídas, desenhar, programar e testar o comando de uma bomba ou de uma esteira numa bancada de 24 V, sem carga na rede.',
  safety: 'baixa-tensao',
  duration: '2 a 4 horas',
  tools: [
    'Multímetro',
    'Chaves de fenda e Phillips pequenas, com cabo isolado',
    'Alicate desencapador e alicate de terminal ilhós',
    'Computador com o software do fabricante do seu CLP',
  ],
  materials: [
    'CLP compacto e fonte de 24 V',
    'Botoeiras NA e NF e chaves que façam o papel de boias e sensores',
    'Lâmpadas ou sinaleiros de 24 V no lugar do contator e das cargas',
    'Fio fino, terminais e etiquetas',
  ],
  sections: [
    {
      title: 'No papel',
      steps: [
        {
          id: 'descrever',
          title: 'Escreva o que a máquina deve fazer',
          text: 'Uma frase para ligar, uma para desligar e uma para cada falha. Inclua o que acontece quando falta energia e ela volta.',
        },
        {
          id: 'lista-es',
          title: 'Monte a lista de entradas e saídas',
          items: [
            'Endereço, nome do componente e número do fio',
            'Se o contato é NA ou NF em repouso',
            'Desliga, térmico e proteções sempre NF, para que um fio rompido pare a máquina',
          ],
        },
        {
          id: 'desenhar',
          title: 'Desenhe o diagrama de ligação e o Ladder',
          text: 'Confira no manual do seu CLP como ligar o comum das entradas e das saídas.',
        },
      ],
    },
    {
      title: 'Montagem',
      steps: [
        {
          id: 'montar',
          title: 'Ligue com a fonte desligada',
          text: 'Identifique cada fio nas duas pontas e puxe de leve cada borne depois de apertar.',
          warning:
            'Nesta bancada, nada de rede nas entradas e saídas. A alimentação de rede da fonte fica fechada em caixa apropriada.',
        },
        {
          id: 'medir',
          title: 'Meça a fonte antes de ligar o CLP',
          measure: {
            what: 'Tensão na saída da fonte, em V CC',
            expected: 'Cerca de 24 V, com a polaridade certa',
          },
        },
      ],
    },
    {
      title: 'Teste',
      steps: [
        {
          id: 'entradas',
          title: 'Teste as entradas com o CLP em STOP',
          text: 'Acione um componente de cada vez e confira se acende o LED da entrada que está na lista.',
        },
        {
          id: 'simular',
          title: 'Passe o programa e rode sem as cargas',
          text: 'Acompanhe na tela o caminho com energia e anote o que cada saída faz em cada situação da sua descrição.',
        },
        {
          id: 'falhas',
          title: 'Provoque as falhas',
          items: [
            'Solte o fio do botão desliga: a máquina tem de parar',
            'Desligue e religue a fonte: nada pode partir sozinho sem você ter decidido isso',
            'Abra o contato do térmico: a saída desliga e o sinaleiro avisa',
          ],
        },
        {
          id: 'registrar',
          title: 'Guarde o programa e o diagrama juntos',
          text: 'Salve o programa com data e deixe uma cópia do diagrama dentro do painel. Quem for consertar depois vai precisar.',
        },
      ],
    },
  ],
});
