/**
 * Lesson 22.9: find what drains the battery of a parked car with a multimeter,
 * from the battery test to the report. 12 V cars only.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'diagnosticar-consumo-parasita',
  title: 'Achar o consumo parasita de um carro',
  summary:
    'Do teste da bateria ao relatório: meça quanto o carro consome desligado, descubra em qual circuito está o excesso e confirme o conserto.',
  safety: 'baixa-tensao',
  duration: '1 a 2 horas, mais o tempo de espera das centrais',
  tools: [
    'Multímetro com escala de corrente de 10 A e de milivolts',
    'Chaves de boca para os bornes',
    'Cabo auxiliar com garras, para manter a continuidade ao intercalar o amperímetro',
    'Sacador de fusíveis',
    'Óculos de proteção',
  ],
  materials: [
    'Manual do carro, com o mapa dos fusíveis',
    'Papel ou celular para anotar as medidas',
  ],
  sections: [
    {
      title: 'Antes de medir',
      steps: [
        {
          id: 'confirmar',
          title: 'Confirme que é carro comum de 12 V e que não há risco na bateria',
          text: 'Não siga se o carro for híbrido ou elétrico com defeito no sistema de alta tensão (cabos **laranja**), ou se a bateria estiver estufada, trincada ou vazando.',
          warning:
            'Bateria libera gás inflamável. Nada de chama ou faísca perto dela, e nunca apoie ferramenta sobre os polos.',
        },
        {
          id: 'bateria',
          title: 'Carregue e teste a bateria',
          text: 'Uma bateria no fim da vida descarrega sozinha e imita o consumo parasita. Carregue e faça o teste de carga da aula de bateria e partida.',
          measure: {
            what: 'Tensão em repouso, horas depois de carregar',
            expected:
              'Típico: 12,6 V ou um pouco mais. Se não passar no teste de carga, troque a bateria antes de procurar consumo.',
          },
        },
        {
          id: 'alternador',
          title: 'Confira se o alternador está carregando',
          text: 'Com o motor ligado, meça a tensão nos polos. Se o problema for falta de carga, a bateria amanhece vazia sem haver consumo parasita nenhum.',
          measure: {
            what: 'Tensão CC com o motor em marcha lenta',
            expected: 'Típico: entre 13,8 V e 14,7 V. Vale o que o manual do carro disser.',
          },
        },
        {
          id: 'codigos',
          title: 'Anote o rádio, os códigos e o que perde memória',
          text: 'Antes de soltar qualquer borne, veja no manual se o rádio pede senha e o que precisa ser reaprendido (vidros, marcha lenta).',
        },
      ],
    },
    {
      title: 'Medir o consumo',
      steps: [
        {
          id: 'preparar',
          title: 'Deixe o carro como se estivesse estacionado',
          text: 'Tudo desligado, chave fora, portas fechadas e trancadas. Para acessar os fusíveis com a porta aberta, feche a trava da porta com uma chave de fenda, para o carro achar que ela está fechada.',
        },
        {
          id: 'intercalar',
          title: 'Intercale o multímetro no cabo negativo',
          text: [
            'Motor desligado. Ponta vermelha no borne **10 A** e preta no **COM**, seletor em corrente contínua.',
            'Ligue o cabo auxiliar entre o borne negativo e o cabo, solte o cabo, coloque o multímetro em paralelo com o auxiliar e só então retire o auxiliar. Assim as centrais não perdem a alimentação.',
          ],
          warning:
            'Com o multímetro em série, **não** dê partida, não ligue o farol e não abra o porta-malas com o motor elétrico: a corrente queima o fusível do aparelho ou coisa pior.',
        },
        {
          id: 'esperar',
          title: 'Espere as centrais dormirem',
          text: 'Logo depois de trancar, várias centrais continuam acordadas. Espere pelo menos 20 a 45 minutos, sem abrir porta. O tempo certo varia de carro para carro.',
          measure: {
            what: 'Corrente total com o carro em repouso',
            expected:
              'Típico: até cerca de 50 mA. O limite do seu carro está no manual de serviço.',
          },
        },
      ],
    },
    {
      title: 'Localizar',
      steps: [
        {
          id: 'milivolts',
          title: 'Meça a queda em cada fusível, sem tirar nenhum',
          text: 'Na escala de milivolts, encoste as pontas nos dois pontinhos metálicos em cima de cada fusível. Fusível por onde não passa corrente marca zero. Anote todos os que marcarem alguma coisa.',
          tip: 'Tirar o fusível pode acordar as centrais; medir a queda não acorda.',
        },
        {
          id: 'tirar',
          title: 'Confirme tirando o fusível suspeito',
          text: 'Com o sacador, tire um fusível de cada vez e olhe a corrente total. Se ela cair, o defeito está naquele circuito. Recoloque antes de passar ao próximo.',
        },
        {
          id: 'sem-fusivel',
          title: 'Se nada mudar, procure o que não tem fusível na caixa',
          text: 'Alternador, motor de partida e alguns fusíveis grandes ficam perto da bateria. Com o carro **sem o cabo negativo**, desligue o cabo do alternador, isole o terminal, ligue a bateria de novo pelo amperímetro e compare.',
          warning:
            'O cabo do alternador está ligado direto na bateria. Nunca solte esse terminal com o negativo conectado.',
        },
      ],
    },
    {
      title: 'Consertar e entregar',
      steps: [
        {
          id: 'consertar',
          title: 'Corrija a causa, não o sintoma',
          text: 'Troque o interruptor travado, refaça a ligação do acessório mal instalado (com fusível e na linha certa) ou mande testar o alternador. Deixar o fusível fora não é conserto.',
        },
        {
          id: 'repetir',
          title: 'Meça de novo, do mesmo jeito',
          text: 'Recoloque tudo, tranque, espere as centrais dormirem e repita a medida.',
          measure: {
            what: 'Corrente total depois do conserto',
            expected: 'Dentro do limite do fabricante (típico: até cerca de 50 mA).',
          },
        },
        {
          id: 'relatorio',
          title: 'Escreva o relatório',
          text: 'Queixa, estado da bateria e do alternador, consumo antes, circuito onde estava o excesso, o que foi feito, consumo depois.',
        },
      ],
    },
  ],
});
