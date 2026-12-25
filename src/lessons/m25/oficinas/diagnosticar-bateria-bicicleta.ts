/**
 * Lesson 25.9: find why an electric bicycle lost range, from the outside of
 * the pack. The pack is not opened: measuring each group needs the balance
 * connector or an app of the BMS, and repairing groups is specialist work.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'diagnosticar-bateria-bicicleta',
  title: 'Diagnosticar a bateria da bicicleta que perdeu autonomia',
  summary:
    'Do relato do dono à decisão: medir a bateria cheia, o carregador, a queda de tensão com carga e a capacidade, e descartar as causas mecânicas antes de condenar a bateria. Sem abrir o pacote de células.',
  safety: 'baixa-tensao',
  duration: '1 a 3 horas',
  tools: [
    'Multímetro na escala de 200 V CC, com pontas em bom estado',
    'Medidor de energia em linha (wattímetro para CC) ou o painel da bicicleta, se mostrar Wh',
    'Calibrador de pneu',
    'Luvas e óculos de proteção',
  ],
  materials: [
    'O carregador original da bicicleta',
    'Um lugar ventilado, sem nada que pegue fogo por perto, para carregar e descarregar',
  ],
  sections: [
    {
      title: 'Antes de medir',
      steps: [
        {
          id: 'inspecao',
          title: 'Olhe a bateria por fora',
          text: 'Procure caixa trincada, estufada ou amassada, cheiro doce de solvente, marcas de calor e conectores escurecidos. Pergunte se a bateria levou queda, molhou ou ficou meses parada descarregada.',
          warning:
            'Bateria estufada, amassada, quente sem estar em uso ou com cheiro forte não é medida nem carregada. Deixe-a do lado de fora, longe de coisas que queimam, e encaminhe para descarte.',
        },
        {
          id: 'relato',
          title: 'Anote o relato com números',
          text: 'Quantos quilômetros fazia e faz agora, com que nível de assistência, em que tipo de trajeto. Pergunte se a bicicleta desliga de repente na subida com o painel ainda mostrando carga: esse sintoma aponta para um grupo fraco.',
        },
      ],
    },
    {
      title: 'Carga e carregador',
      steps: [
        {
          id: 'carregador',
          title: 'Meça a saída do carregador sem a bateria',
          text: 'Ligue o carregador na tomada sem a bateria e meça no conector de saída, respeitando a polaridade marcada.',
          measure: {
            what: 'Tensão de saída do carregador sem carga',
            expected:
              'Perto de 42 V para bateria de 36 V (10S) e de 54,6 V para 48 V (13S). Bem abaixo disso, o carregador não completa a carga.',
          },
          tip: 'Alguns carregadores só liberam a tensão quando sentem uma bateria ligada. Nesse caso, meça no fim de uma carga completa.',
        },
        {
          id: 'carga-completa',
          title: 'Carregue até o carregador indicar que terminou',
          text: 'Deixe a carga ir até a luz mudar e, se possível, mais uma ou duas horas: é nesse fim de carga que muitos BMS balanceiam os grupos.',
        },
        {
          id: 'total',
          title: 'Meça a bateria cheia',
          text: 'Espere meia hora depois da carga e meça a tensão nos terminais de descarga.',
          measure: {
            what: 'Tensão da bateria cheia, em repouso',
            expected:
              'Perto de 41,5 a 42 V numa 10S. Bem abaixo disso, com o carregador bom, um grupo está enchendo antes dos outros.',
          },
        },
      ],
    },
    {
      title: 'Grupos e capacidade',
      steps: [
        {
          id: 'grupos',
          title: 'Leia a tensão de cada grupo',
          text: 'Use o aplicativo do BMS, quando ele tem Bluetooth, ou meça no conector de balanceamento entre fios vizinhos, um grupo por vez. Anote todos.',
          measure: {
            what: 'Diferença entre o grupo mais alto e o mais baixo',
            expected:
              'Menos de 0,03 V numa bateria saudável e balanceada. Diferença maior aponta para um grupo fraco ou desbalanceado.',
          },
          warning:
            'No conector de balanceamento, as pontas do multímetro ficam a milímetros uma da outra. Um escorregão põe um grupo em curto. Use pontas finas e não meça com pressa.',
        },
        {
          id: 'subida',
          title: 'Meça com carga',
          text: 'Com o aplicativo do BMS aberto, suba uma ladeira com assistência alta, ou use uma carga de teste. Veja qual grupo cai mais.',
          measure: {
            what: 'Queda de cada grupo com cerca de 25 A',
            expected:
              'Todos caem mais ou menos o mesmo. Um que cai bem mais que os outros tem resistência alta: células velhas ou uma célula aberta no grupo.',
          },
        },
        {
          id: 'capacidade',
          title: 'Faça o teste de capacidade',
          text: 'Com a bateria cheia, descarregue a corrente constante (rodando em plano ou com carga de teste) até o BMS cortar, medindo a energia entregue.',
          measure: {
            what: 'Energia até o corte',
            expected:
              'Perto do valor da etiqueta (Wh = V × Ah) numa bateria nova; 70 a 80 % disso já é desgaste normal depois de alguns anos. Bem abaixo, a bateria ou um grupo está no fim.',
          },
          warning:
            'Fique perto durante todo o teste. Se algo esquentar demais, desligue a carga e afaste a bateria.',
        },
      ],
    },
    {
      title: 'Descartar o mecânico e decidir',
      steps: [
        {
          id: 'mecanico',
          title: 'Gire a roda e calibre o pneu',
          text: 'Com o motor desligado, gire a roda com a mão. Ela deve girar várias voltas. Confira a pressão indicada na lateral do pneu e se a pastilha não raspa no disco.',
        },
        {
          id: 'decidir',
          title: 'Decida com os números',
          items: [
            'Carregador abaixo da tensão: troque o carregador por um da mesma tensão e corrente.',
            'Grupos desbalanceados com queda igual na subida: carga longa para o BMS balancear.',
            'Um grupo que cai mais e capacidade baixa: oficina especializada ou bateria nova.',
            'Bateria boa e roda presa ou pneu murcho: o conserto é mecânico.',
          ],
          warning:
            'Não solde ferro de solda direto nas células nem abra o pacote para trocar um grupo em casa. As tiras são soldadas a ponto, as células novas precisam ser iguais às outras, e um curto dentro do pacote vira incêndio.',
        },
      ],
    },
  ],
});
