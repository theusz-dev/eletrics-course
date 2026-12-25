/** Lesson 24.8: build, test and drive the relay module. Low voltage only. */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'modulo-de-rele-esp32',
  title: 'Montar e testar o módulo de relé',
  summary:
    'Solde a placa, teste com a fonte limitada e acione o relé com um ESP32. Só baixa tensão.',
  safety: 'baixa-tensao',
  duration: '1 a 2 horas',
  tools: [
    'Ferro de solda com suporte e esponja',
    'Alicate de corte e lupa',
    'Multímetro',
    'Fonte de 5 V com limite de corrente',
    'Óculos de proteção',
  ],
  materials: [
    'Placa fabricada do módulo',
    'R1 e R2 de 1 kΩ, D1 1N4148, Q1 BC337',
    'LD1 LED verde de 3 mm, C1 de 100 µF 25 V',
    'K1 relé de 5 V e dois bornes de 3 vias (confira o encaixe na placa impressa em 1:1)',
    'Placa ESP32 e três fios',
  ],
  sections: [
    {
      title: 'Soldar',
      steps: [
        {
          title: 'Confira as peças contra a lista',
          text: 'Separe cada peça, confira o valor dos resistores com o multímetro e compare a pinagem do transistor com a folha de dados.',
        },
        {
          title: 'Solde as peças baixas primeiro',
          text: 'R1, R2 e D1. A faixa do diodo segue o desenho da serigrafia.',
          model: { part: 'solder-joint' },
        },
        {
          title: 'Solde transistor, LED e capacitor',
          text: 'Observe a orientação dos três. O terminal longo do LED é o anodo; a faixa do capacitor marca o negativo.',
          warning: 'Capacitor eletrolítico invertido pode estourar.',
        },
        {
          title: 'Solde o relé e os bornes',
          text: 'Deixe o corpo encostado na placa. As entradas dos bornes ficam para fora.',
          model: { part: 'relay-driver-board', props: { assembled: true } },
        },
      ],
    },
    {
      title: 'Testar sozinho',
      steps: [
        {
          title: 'Inspecione com lupa',
          items: [
            'Sem pontes entre ilhas',
            'Todas as pernas soldadas e cortadas',
            'Polaridades certas',
          ],
        },
        {
          title: 'Meça entre VCC e GND, sem ligar',
          measure: { what: 'Resistência entre VCC e GND', expected: 'Sobe e passa de 100 kΩ' },
          warning: 'Perto de zero é curto: não ligue.',
        },
        {
          title: 'Ligue 5 V com limite de 100 mA',
          measure: { what: 'Corrente da fonte sem sinal', expected: 'Praticamente 0 mA' },
        },
        {
          title: 'Ligue SIN ao VCC com um fio',
          measure: {
            what: 'Corrente e som',
            expected:
              'O relé estala, o LED acende e a corrente vai a cerca de 80 mA (bobina, base e LED juntos)',
          },
          tip: 'Retire o fio e confira se o relé solta.',
        },
      ],
    },
    {
      title: 'Ligar ao ESP32',
      steps: [
        {
          title: 'Ligue os três fios com tudo desligado',
          items: [
            '5 V da fonte em VCC',
            'GPIO 26 do ESP32 em SIN',
            'GND comum entre fonte, placa e ESP32',
          ],
          warning: 'Nunca leve 5 V a um pino do ESP32.',
          model: { part: 'dev-board', props: { variant: 'esp32' } },
        },
        {
          title: 'Grave o programa e observe',
          text: 'O relé deve ligar por 2 segundos e desligar por 2 segundos.',
        },
        {
          title: 'Ligue uma carga de baixa tensão',
          text: 'Uma lâmpada de 12 V entre o contato NA e a fonte de 12 V dela, com o comum no outro lado da fonte.',
          warning: 'Nada de 127 V ou 220 V nesta placa.',
        },
      ],
    },
  ],
});
