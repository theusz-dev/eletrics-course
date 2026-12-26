/**
 * Lesson 30.10: a fiber connection that is slow or drops, from the
 * customer's complaint to the report. Home with an ONU, a Wi-Fi router and
 * some wired devices.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'internet-que-cai',
  title: 'Diagnosticar a internet que fica lenta ou cai',
  summary:
    'Separe os trechos e meça cada um: a luz que chega na ONU, o cabo de rede, o Wi-Fi perto e longe do roteador, a alimentação. Conserte só o trecho que falhou e prove com uma medida antes e depois.',
  safety: 'baixa-tensao',
  duration: '1 a 2 horas',
  tools: [
    'Notebook com porta de rede e um aplicativo de teste de velocidade',
    'Celular com um aplicativo analisador de Wi-Fi',
    'Testador de cabo de rede',
    'Medidor de potência óptica com adaptador SC, e caneta de luz vermelha (VFL)',
    'Limpador de conector óptico (tipo caneta ou cassete) e tampas de proteção',
    'Multímetro',
  ],
  materials: [
    'Cabo de rede Cat5e ou Cat6 de cobre, de fábrica, para teste',
    'Cordão óptico SC/APC (verde) de reserva',
    'Plugues RJ45 e alicate de crimpar',
  ],
  sections: [
    {
      title: 'Ouvir e separar',
      steps: [
        {
          id: 'queixa',
          title: 'Ouça a queixa com detalhes',
          text: [
            'Cai ou fica lenta? Em todos os aparelhos ou num só? No cabo e no Wi-Fi? Em que hora do dia? Mudou alguma coisa de lugar?',
            'Cada resposta separa um trecho: "só no quarto" aponta para o Wi-Fi; "todos os aparelhos, todas as luzes apagam" aponta para a alimentação.',
          ],
        },
        {
          id: 'luzes',
          title: 'Olhe as luzes da ONU',
          measure: {
            what: 'Luzes POWER, PON e LOS',
            expected:
              'POWER e PON acesas fixas, LOS apagada. LOS vermelha ou piscando é falta de luz na fibra; todas apagando juntas é falta de energia.',
          },
        },
      ],
    },
    {
      title: 'A fibra',
      steps: [
        {
          id: 'potencia',
          title: 'Leia a potência óptica recebida',
          text: 'Pelo menu da ONU ou com o medidor de potência no lugar dela, em 1490 nm.',
          measure: {
            what: 'Potência recebida',
            expected:
              'Típico: entre −15 e −25 dBm. Perto de −27 dBm ou abaixo, procure a perda antes de mexer em qualquer outra coisa.',
          },
          warning:
            'Nunca olhe para a ponta de uma fibra ou de um conector, nem com lupa comum. A luz da rede é infravermelha e invisível, e pode ferir o olho.',
        },
        {
          id: 'conector',
          title: 'Limpe e inspecione o conector antes de medir de novo',
          text: 'Limpe com o limpador próprio, a seco. Conector APC (verde) só encaixa em APC: nunca troque por um azul (UPC).',
        },
        {
          id: 'caminho',
          title: 'Ache o trecho com perda',
          text: 'Meça em pontos ao longo do caminho, da caixa do poste até a ONU, e use a caneta de luz vermelha para ver onde a luz escapa.',
          tip: 'Grampos da fachada, passagens por portas e janelas e cordões presos atrás de móveis são os pontos mais comuns.',
        },
      ],
    },
    {
      title: 'O cabo e o Wi-Fi',
      steps: [
        {
          id: 'cabo',
          title: 'Teste a velocidade no cabo',
          text: 'Notebook ligado direto no roteador, com o Wi-Fi do notebook desligado.',
          measure: {
            what: 'Velocidade de download e velocidade negociada da porta',
            expected:
              'Perto da velocidade do plano, com a porta em 1.000 Mb/s. Travado em 94 Mb/s com porta em 100 Mb/s: teste o cabo.',
          },
        },
        {
          id: 'wifi',
          title: 'Teste o Wi-Fi perto e longe do roteador',
          measure: {
            what: 'Sinal (dBm) e velocidade, a 2 m do roteador e no cômodo da queixa',
            expected:
              'Perto: rápido. Longe: sinal acima de −67 dBm para vídeo e chamadas. Lento até perto do roteador: veja os canais e a faixa de 5 GHz.',
          },
        },
      ],
    },
    {
      title: 'Alimentação e entrega',
      steps: [
        {
          id: 'fonte',
          title: 'Confira as fontes da ONU e do roteador',
          text: 'Meça a tensão da fonte com a ONU ligada e veja o registro de reinícios. Fonte de reposição: mesma tensão, mesma polaridade, mesmo conector e corrente igual ou maior.',
        },
        {
          id: 'relatorio',
          title: 'Prove o conserto e escreva o relatório',
          items: [
            'Queixa do cliente e o que foi confirmado',
            'Potência óptica e velocidades, antes e depois',
            'O que foi trocado, limpo ou refeito, e onde',
            'Recomendações (posição do roteador, ponto mesh, cabo novo)',
          ],
        },
      ],
    },
  ],
});
