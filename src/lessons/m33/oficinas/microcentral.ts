/**
 * Lesson 33.10: plan, install and start a micro hydro plant on a farm, off
 * the distribution grid: measure the head and the flow, size it, intake and
 * penstock, turbine and generator, the electronic load controller with its
 * ballast, the connection to the house through a changeover switch, and the
 * first start. Values are those of the lesson (32 m, 25 L/s, about 5 kW).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'microcentral',
  title: 'Planejar e ligar a microcentral do sítio',
  summary:
    'Meça a queda e a vazão do riacho, calcule a potência, monte a tomada d’água, a tubulação e a casa de máquinas, ligue o gerador e o controlador de carga ao quadro da casa e faça a primeira partida, sempre isolada da rede da distribuidora.',
  safety: 'rede',
  duration: 'Medições em um dia; a obra, em semanas',
  tools: [
    'Mangueira transparente de nível com uns 20 m, trena e caderno',
    'Balde de volume conhecido (ou de 20 L) e cronômetro do celular',
    'Manômetro de 0 a 6 bar com rosca para a tubulação',
    'Multímetro com frequencímetro (Hz) e alicate amperímetro',
    'Tacômetro (de contato ou óptico)',
    'Testador de tensão e cadeado para bloquear o disjuntor',
  ],
  materials: [
    'Grade de tomada d’água e caixa de areia (decantação)',
    'Tubo de PVC ou PEAD de 150 mm para a pressão da queda, com respiro no ponto alto',
    'Registro de gaveta na entrada da turbina e manômetro',
    'Turbina (Pelton para essa queda) e gerador síncrono de 220 V, 60 Hz e 4 polos, de uns 7 kVA',
    'Controlador eletrônico de carga com lastro de 4,8 kW (resistências de aquecimento em água ou ao ar)',
    'Quadro com disjuntor geral, DR e DPS; chave reversora entre a microcentral e a rede, se a casa tiver as duas',
    'Haste de aterramento e cabos dimensionados para a distância até a casa',
  ],
  sections: [
    {
      title: 'Medir o riacho',
      steps: [
        {
          id: 'queda',
          title: 'Meça a queda com a mangueira de nível',
          text: [
            'Encha a mangueira transparente de água, sem bolhas. Uma pessoa segura uma ponta no nível da água onde será a tomada; a outra desce a encosta até a água da mangueira ficar na borda da ponta de baixo.',
            'Meça a altura dessa ponta até o chão, anote, mude de lugar e repita até chegar ao ponto da casa de máquinas. A soma das alturas é a queda bruta.',
          ],
          measure: { what: 'Queda bruta', expected: 'No exemplo da aula, 32 m' },
        },
        {
          id: 'vazao',
          title: 'Meça a vazão na seca',
          text: [
            'Num ponto em que a água cai de uma pedra ou de um cano provisório, encha o balde e cronometre. Repita três vezes e tire a média.',
            'Faça a medida no fim da seca, em agosto ou setembro no Sudeste: a usina precisa funcionar com a água do pior mês, e deixe sempre uma parte do riacho correndo no leito.',
          ],
          measure: {
            what: 'Vazão',
            expected: 'Balde de 20 L cheio em 0,8 s dá 25 L/s',
            how: 'vazão = volume ÷ tempo',
          },
        },
        {
          id: 'potencia',
          title: 'Calcule a potência',
          text: 'P = 9,81 × vazão (m³/s) × queda líquida (m) × rendimento. Para uma microcentral, use um rendimento de 0,6 a 0,7 do conjunto todo. Com 0,025 m³/s, 31 m de queda líquida e 0,65: cerca de 4,9 kW.',
          tip: 'A soma das cargas que ficam ligadas ao mesmo tempo precisa caber nesse número. Um chuveiro de 5,5 kW sozinho já passa: água quente do banho é melhor vir de aquecedor solar ou a gás.',
        },
      ],
    },
    {
      title: 'Água até a turbina',
      steps: [
        {
          id: 'tomada',
          title: 'Monte a tomada d’água e a caixa de areia',
          text: 'Uma pequena soleira desvia parte do riacho para uma caixa onde a água perde velocidade e a areia assenta. A grade na entrada do tubo segura folhas e galhos.',
          warning:
            'O uso da água de um riacho pode precisar de autorização do órgão de recursos hídricos ou ambiental do estado. Consulte antes da obra.',
        },
        {
          id: 'tubulacao',
          title: 'Instale a tubulação forçada',
          items: [
            'Diâmetro que mantenha a perda abaixo de uns 10 % da queda: 150 mm, no exemplo, perde cerca de 1,2 m',
            'Tubo e conexões para a pressão da queda inteira, com folga para o golpe de aríete',
            'Respiro no ponto mais alto do traçado, para o ar sair',
            'Tubo ancorado nas curvas, onde a água empurra com força',
          ],
        },
        {
          id: 'turbina',
          title: 'Assente a turbina e o gerador',
          text: 'Turbina e gerador numa base firme, alinhados. Com correia, a relação das polias leva a rotação da turbina aos 1.800 rpm do gerador de 4 polos. Uma proteção cobre a correia e as polias.',
          model: { part: 'pelton-wheel', props: { running: true } },
        },
      ],
    },
    {
      title: 'A parte elétrica',
      steps: [
        {
          id: 'controlador',
          title: 'Ligue o controlador de carga e o lastro',
          text: [
            'O controlador mede a frequência e manda para o lastro a potência que a casa não está usando. A turbina trabalha sempre com a mesma carga total, e a frequência fica em 60 Hz.',
            'O lastro precisa aguentar a potência inteira da usina. Resistências em água podem aquecer a água do banho ou do tanque.',
          ],
        },
        {
          id: 'quadro',
          title: 'Faça o quadro e a ligação com a casa',
          items: [
            'Disjuntor geral do gerador, DR e DPS no quadro',
            'Aterramento com haste e neutro do gerador ligado ao terra no quadro principal',
            'Se a casa também tem a rede da distribuidora: chave reversora que nunca liga as duas fontes juntas',
          ],
          warning:
            'Nunca ligue a microcentral numa tomada ou em paralelo com a rede da distribuidora. Na falta de energia, ela energizaria a rede da rua e poderia matar quem estivesse consertando. Ligar à rede exige projeto, profissional habilitado e aprovação da distribuidora.',
        },
      ],
    },
    {
      title: 'A primeira partida',
      steps: [
        {
          id: 'partida',
          title: 'Abra a água devagar',
          text: 'Com o disjuntor da casa desligado e o lastro ligado, abra o registro devagar. A turbina sobe de rotação, o gerador excita e o controlador passa a jogar a potência no lastro.',
          warning:
            'Abra e feche o registro sempre devagar. Fechar de uma vez dá um golpe de aríete que pode estourar o tubo.',
          measure: {
            what: 'Frequência e tensão sem a casa',
            expected: '60 Hz e 220 V, com uns 20 A no lastro',
          },
        },
        {
          id: 'carga',
          title: 'Ligue a casa e confira',
          text: 'Ligue o disjuntor da casa e depois as cargas, uma a uma. A corrente do lastro cai na mesma medida e a frequência quase não mexe.',
          measure: {
            what: 'Com o chuveiro ligado',
            expected: 'Perto de 60 Hz e 220 V; o lastro ainda recebe alguma potência',
          },
        },
        {
          id: 'registro',
          title: 'Anote os valores de referência',
          text: 'Pressão parado e rodando, rotações da turbina e do gerador, frequência, tensão e corrente do lastro, temperatura dos mancais. Quando a usina der problema, compare com estes números.',
        },
      ],
    },
  ],
});
