/**
 * Lesson 28.10: build, tune and test an AM receiver on a wooden board or a
 * perforated board: antenna and ground, tuned circuit, germanium detector
 * and a one-transistor audio stage on a 9 V battery, with an output for a
 * powered speaker. Values are those of the lesson's circuits.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'receptor-am',
  title: 'Montar e ajustar um receptor AM',
  summary:
    'Monte um rádio de galena, ouça as estações no fone de cristal, acrescente um estágio de áudio com transistor e ligue numa caixinha de som. No fim, meça cada etapa para saber o que esperar quando um rádio chegar com defeito.',
  safety: 'baixa-tensao',
  duration: '2 a 3 horas',
  tools: [
    'Ferro de solda de 25 W a 40 W, solda e sugador',
    'Multímetro com modo diodo',
    'Osciloscópio, se tiver (um de entrada para celular ou computador serve para o áudio)',
    'Alicate de corte, descascador e chave de fenda pequena',
  ],
  materials: [
    'Tábua de madeira de uns 18 × 12 cm, ou placa perfurada',
    'Tubo de papelão ou PVC de 50 mm e uns 15 m de fio esmaltado de 0,3 mm a 0,5 mm (ou uma antena de ferrite pronta)',
    'Capacitor variável de 10 pF a 365 pF, de rádio velho ou novo',
    'Diodo de germânio (tipo 1N34A) ou Schottky de sinal',
    'Capacitor cerâmico de 1 nF e fone de cristal de alta impedância',
    'Transistor NPN de uso geral (tipo BC548), resistores de 47 kΩ, 10 kΩ, 4,7 kΩ, 820 Ω e 220 Ω',
    'Capacitores eletrolíticos de 1 µF (dois) e 100 µF, de 16 V ou mais',
    'Bateria de 9 V com clipe, chave liga-desliga e plugue P2 para a caixinha de som',
    'Uns 20 m de fio para a antena, dois isoladores e fio para o terra',
    'Quatro bornes ou parafusos com arruela',
  ],
  sections: [
    {
      title: 'Antena e terra',
      steps: [
        {
          id: 'antena',
          title: 'Estique a antena longe da rede elétrica',
          text: [
            'Um fio de 10 m a 30 m, o mais alto que der com segurança, preso com isoladores nas pontas: de uma janela a uma árvore, por exemplo.',
            'Desça do fio até o rádio com outro fio, sem encostar em calhas, grades ou paredes molhadas.',
          ],
          warning:
            'A antena nunca passa por cima, por baixo ou perto dos fios dos postes, da entrada de energia da casa ou de qualquer fio elétrico. Em tempestade, desligue a antena do rádio e ligue-a ao terra, do lado de fora.',
        },
        {
          id: 'terra',
          title: 'Faça um terra de rádio',
          text: 'Prenda o fio de terra numa haste metálica enterrada pelo menos 50 cm em solo úmido, ou numa torneira de cano metálico que vá para o chão. Lixe o ponto e aperte bem.',
          warning:
            'Nunca use o pino de terra, o neutro ou a fase da tomada. Eles fazem parte da instalação elétrica e podem ter tensão.',
        },
      ],
    },
    {
      title: 'O rádio de galena',
      steps: [
        {
          id: 'bobina',
          title: 'Enrole a bobina',
          text: [
            'Enrole umas 60 espiras juntinhas no tubo de 50 mm, sem sobrepor, e prenda as pontas passando o fio por dois furinhos no tubo. Isso dá perto de 240 µH.',
            'Raspe o esmalte das pontas com estilete ou lixa fina antes de soldar: com o esmalte, a solda não pega.',
          ],
          model: { part: 'crystal-radio' },
        },
        {
          id: 'montar-galena',
          title: 'Monte o circuito sintonizado e o detector',
          items: [
            'Antena no topo da bobina; terra na ponta de baixo',
            'Capacitor variável em paralelo com a bobina: estator no topo, rotor (carcaça) no terra',
            'Diodo do topo da bobina para o borne do fone, com a faixa (cátodo) do lado do fone',
            'Capacitor de 1 nF do borne do fone para o terra; fone de cristal entre os dois bornes',
          ],
          tip: 'Solde o diodo de germânio rápido, segurando o terminal com um alicate de bico entre o corpo e a solda: ele não gosta de calor.',
        },
        {
          id: 'ouvir',
          title: 'Ouça e sintonize',
          text: 'Num lugar silencioso, gire o capacitor devagar de ponta a ponta. A emissora mais forte aparece primeiro, baixinho. Anote em que posição aparece cada uma.',
          measure: {
            what: 'Tensão contínua no borne do fone, com o multímetro em 2 V CC, na estação mais forte',
            expected:
              'Algumas centenas de milivolts, típico. Entre estações, perto de zero. Se ficar zero em todo o giro, confira a antena, o terra e o diodo.',
          },
        },
        {
          id: 'derivacao',
          title: 'Melhore a seletividade, se as estações se misturarem',
          text: 'Passe a antena do topo da bobina para uma derivação, a uns 15 ou 20 espiras do terra (raspe o esmalte de um ponto e solde ali). O volume cai um pouco e as estações se separam.',
        },
      ],
    },
    {
      title: 'O amplificador de áudio',
      steps: [
        {
          id: 'polarizar',
          title: 'Monte o estágio com o transistor',
          items: [
            '47 kΩ da linha de +9 V à base, e 10 kΩ da base ao terra',
            '4,7 kΩ da linha de +9 V ao coletor',
            '220 Ω e 820 Ω em série, do emissor ao terra; o capacitor de 100 µF em paralelo com o de 820 Ω, negativo no terra',
            'Capacitor de 1 µF da saída do detector à base (negativo do lado do detector) e outro do coletor ao plugue P2 (negativo do lado do plugue)',
          ],
          tip: 'Confira os terminais do transistor no modo diodo antes de soldar: base para emissor e base para coletor conduzem, coletor para emissor não.',
        },
        {
          id: 'medir-repouso',
          title: 'Meça antes de ligar a caixinha',
          text: 'Ligue a bateria, sem sinal (gire o dial para um ponto sem estação), e meça as tensões em relação ao terra.',
          measure: {
            what: 'Tensões na base, no emissor e no coletor, sem sinal',
            expected:
              'Base perto de 1,5 V, emissor perto de 0,9 V e coletor perto de 5 V, típicos. Coletor em 9 V: transistor cortado ou aberto. Coletor perto de 1 V: transistor saturado ou em curto.',
          },
        },
        {
          id: 'caixinha',
          title: 'Ligue a caixinha de som e ajuste',
          text: 'Ligue o plugue P2 na entrada auxiliar de uma caixinha de som com amplificador, com o volume dela baixo. Sintonize a estação forte e suba o volume aos poucos.',
          measure: {
            what: 'Áudio no coletor, com o osciloscópio, na estação forte',
            expected:
              'Cerca de 10 vezes o áudio da saída do detector, sem achatar. Se achatar, a estação está forte demais para o estágio: use a derivação mais baixa da bobina.',
          },
        },
      ],
    },
    {
      title: 'Conferir e guardar',
      steps: [
        {
          id: 'anotar',
          title: 'Anote as medidas de referência',
          items: [
            'Posição do dial de cada estação',
            'Tensão no borne do fone na estação mais forte',
            'Tensões da base, do emissor e do coletor sem sinal',
            'Tensão da bateria com o rádio tocando',
          ],
          tip: 'São essas medidas que vão dizer, no dia em que o rádio falhar, onde o sinal parou.',
        },
        {
          id: 'desligar',
          title: 'Desligue a antena ao guardar',
          text: 'Tire a bateria e solte a antena do rádio quando não estiver usando, e sempre que houver previsão de tempestade.',
        },
      ],
    },
  ],
});
