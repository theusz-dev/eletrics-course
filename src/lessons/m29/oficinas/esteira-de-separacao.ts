/*
 * Workshop of lesson 29.10 (`<Workshop id="esteira-de-separacao" />`): find
 * the defect of a sorting conveyor with a PLC, sensors, encoder, a pneumatic
 * ejector and an inverter, from the complaint to the test with known parts.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'esteira-de-separacao',
  title: 'Diagnosticar uma esteira de separação',
  summary:
    'Da queixa do operador ao teste com peças conhecidas: confirme o sintoma, siga o sinal do sensor à entrada, da saída à válvula e do encoder ao programa, conserte e deixe registrado.',
  safety: 'rede',
  duration: '1 a 2 horas',
  tools: [
    'Multímetro com pontas finas',
    'Cadeado e etiqueta de bloqueio para o painel e para a válvula de ar',
    'Chaves de fenda pequenas, de cabo isolado',
    'Trena ou régua metálica',
    'Notebook com o software do CLP e o cabo de programação',
  ],
  materials: [
    'Esquema elétrico do painel e lista de entradas e saídas',
    'Duas peças conhecidas: uma de metal e uma de plástico',
    'Pano limpo e álcool isopropílico para lentes de sensor',
  ],
  sections: [
    {
      title: 'Antes de mexer',
      steps: [
        {
          id: 'queixa',
          title: 'Ouça a queixa e veja a máquina funcionando',
          text: [
            'Pergunte desde quando, o que mudou (troca de peça, de produto, manutenção) e se o defeito é sempre ou de vez em quando.',
            'Veja pelo menos dez peças passarem e conte quantas vão para a caixa errada, e de que tipo.',
          ],
        },
        {
          id: 'ihm',
          title: 'Leia os alarmes na IHM, ordenados por hora',
          text: 'O primeiro alarme da sequência costuma ser a causa; os outros são consequência. Anote a hora e a mensagem antes de reconhecer.',
        },
      ],
    },
    {
      title: 'Seguir os sinais, com a máquina ligada e protegida',
      steps: [
        {
          id: 'leds-entrada',
          title: 'Compare o LED de cada sensor com o LED da entrada do CLP',
          text: 'Passe uma peça conhecida à mão, devagar, com a esteira parada e a área protegida. Os dois LEDs devem acender juntos.',
          measure: {
            what: 'Tensão entre o borne da entrada e o 0 V, com o sensor detectando',
            expected:
              'Perto de 24 V numa entrada PNP. Se o LED do sensor acende e a entrada fica em 0 V, confira o tipo do sensor (PNP ou NPN), o fio preto e o comum das entradas.',
          },
          warning:
            'Não ponha a mão na esteira em movimento nem na frente do cilindro. Teste sensores com a máquina parada ou em modo manual, com a proteção no lugar.',
        },
        {
          id: 'saida-valvula',
          title: 'Acione a saída da válvula em modo manual e veja o cilindro',
          text: 'Pelo modo manual da IHM ou pelo botão de acionamento manual da própria válvula, avance e recue o cilindro.',
          measure: {
            what: 'Tensão no conector da bobina com a saída ligada; resistência da bobina sem o conector',
            expected:
              '24 V no conector. A bobina medida solta tem algumas dezenas a centenas de ohms; infinito é bobina aberta. Se o acionamento manual mexe o cilindro e a bobina não, o problema é elétrico.',
          },
        },
        {
          id: 'ar',
          title: 'Confira a pressão de ar',
          text: 'Leia o manômetro da unidade de preparação de ar com o cilindro parado e durante os movimentos.',
          measure: {
            what: 'Pressão na entrada da válvula',
            expected:
              'A indicada no projeto da máquina (tipicamente perto de 6 bar), sem cair muito durante o movimento. Queda grande aponta filtro entupido, regulador fechado ou vazamento.',
          },
        },
        {
          id: 'encoder',
          title: 'Confira o encoder com uma régua',
          text: 'Com a esteira em velocidade baixa, marque a correia, deixe andar uma distância medida e compare com o que o CLP contou.',
          measure: {
            what: 'Contagens do encoder para uma distância medida',
            expected:
              'Distância ÷ (milímetros por contagem). Contagem menor e diferente a cada vez aponta roda patinando ou acoplamento solto.',
          },
        },
      ],
    },
    {
      title: 'Consertar e entregar',
      steps: [
        {
          id: 'bloqueio',
          title: 'Desligue, bloqueie e despressurize antes de trocar peças',
          text: 'Desligue o disjuntor do painel e a válvula geral de ar, ponha cadeado e etiqueta, alivie o ar do circuito e confirme a ausência de tensão com o multímetro testado antes.',
          warning:
            'Ar comprimido guardado move o cilindro mesmo com o painel desligado. Feche e alivie o ar antes de pôr a mão na frente dele.',
        },
        {
          id: 'trocar',
          title: 'Troque ou ajuste só o que a medida apontou',
          items: [
            'Sensor do tipo errado: troque pelo tipo certo, não mude o comum das entradas que outros sensores usam.',
            'Bobina aberta: troque a bobina com a mesma tensão e o mesmo conector.',
            'Lente suja: limpe com pano e álcool isopropílico e veja se precisa de proteção contra respingos.',
            'Encoder patinando: ajuste a mola de pressão da roda e limpe a correia.',
          ],
        },
        {
          id: 'testar',
          title: 'Teste com peças conhecidas e registre',
          text: 'Remova o bloqueio na ordem certa, rode pelo menos vinte peças misturadas e confira as duas caixas. Anote no histórico da máquina o sintoma, a medida que achou o defeito e o que foi trocado.',
        },
      ],
    },
  ],
});
