/**
 * Workshop of lesson 17.4 (`<Workshop id="instalar-fechadura-eletrica" />`):
 * install a surface-mounted electric lock on the pedestrian gate and wire it
 * to the door phone and an exit button. Typical construction; the manuals of
 * the lock and the door phone win.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'instalar-fechadura-eletrica',
  title: 'Instalar a fechadura elétrica do portão social',
  summary:
    'Fixar a fechadura e o batente na posição certa, passar o cabo até o porteiro, ligar o botão de saída em paralelo, medir a tensão na fechadura com o botão apertado e testar com e sem energia.',
  safety: 'baixa-tensao',
  duration: '3 a 5 horas',
  tools: [
    'Multímetro com tensão CA (V~) e resistência (Ω)',
    'Furadeira com brocas para metal e para alvenaria',
    'Chaves de fenda e Phillips, alicate de corte e desencapador',
    'Passa-fio (guia) para o eletroduto até o portão',
    'Nível, trena e lápis',
  ],
  materials: [
    'Fechadura elétrica de sobrepor de 12 V com batente (contra-testa)',
    'Cabo de dois pares ou mais até o portão: cabo de interfone para trechos curtos, cabo PP de 0,75 mm² ou mais para trechos longos',
    'Botão de saída (pulsador) para parede externa, com tampa contra chuva',
    'Eletroduto ou mangueira enterrada até o portão, e caixa de passagem',
    'Parafusos autoatarraxantes ou rebites para a chapa do portão',
  ],
  sections: [
    {
      title: 'Antes de começar',
      steps: [
        {
          id: 'conta',
          title: 'Faça a conta do cabo',
          text: 'Meça o caminho da casa até o portão e use a calculadora da aula. Se a corrente ficar abaixo de 0,6 A com um par, junte dois ou três pares ou use um cabo mais grosso.',
          measure: {
            what: 'Resistência do cabo, com as pontas emendadas no portão',
            expected: 'O valor da calculadora (ida e volta), em geral alguns ohms',
          },
        },
        {
          id: 'desligar-porteiro',
          title: 'Desligue o porteiro da tomada',
          text: 'O transformador do porteiro fica ligado à rede. Tire-o da tomada (ou desligue o disjuntor) antes de mexer nos bornes da fonte. Do lado da fechadura, a tensão é baixa (12 V), mas um curto no cabo pode queimar o fusível da fonte.',
        },
      ],
    },
    {
      title: 'Fixar',
      steps: [
        {
          id: 'posicao',
          title: 'Marque a altura da fechadura e do batente',
          text: 'Com o portão fechado, marque a fechadura na folha do portão e o batente na coluna, na mesma altura, com o nível. A lingueta precisa entrar inteira no batente, com uns 2 mm de folga.',
        },
        {
          id: 'fixar',
          title: 'Fixe a caixa e o batente',
          text: 'Fure a chapa do portão e fixe a caixa com os parafusos indicados. Fixe o batente na coluna com bucha e parafuso. A face do chanfro da lingueta fica do lado em que o portão fecha.',
          model: { part: 'electric-lock', explode: true },
          tip: 'Se a fechadura ficar no portão (que se mexe), o cabo passa por uma mola ou por um tubo flexível na dobradiça. Se ela ficar na coluna, o cabo não se mexe e dura mais.',
        },
      ],
    },
    {
      title: 'Ligar',
      steps: [
        {
          id: 'cabo',
          title: 'Passe o cabo e ligue a fechadura',
          text: 'Passe o cabo pelo eletroduto até a caixa de passagem do portão. Ligue um par aos dois bornes da fechadura (ela não tem polaridade em CA). Se for usar dois pares juntos, emende os fios de mesma função dos dois lados.',
        },
        {
          id: 'botoes',
          title: 'Ligue o porteiro e o botão de saída em paralelo',
          text: 'Na fonte do porteiro, o par da fechadura vai nos bornes marcados (FE, FECH ou similar). O botão de saída vai em paralelo com o contato do interfone: um fio em cada lado do contato.',
          warning:
            'Não ligue a fechadura direto na tomada nem num transformador maior "para garantir": a bobina é feita para pulsos de 12 V e queima em poucos minutos se ficar ligada.',
        },
      ],
    },
    {
      title: 'Testar',
      steps: [
        {
          id: 'medir',
          title: 'Meça a tensão na fechadura com o botão apertado',
          text: 'Religue o porteiro. Com o multímetro em V~ nos bornes da fechadura, peça para alguém apertar o botão do interfone.',
          measure: {
            what: 'Tensão na fechadura, com o botão apertado',
            expected: 'Perto de 11 V a 12 V. Abaixo de 9 V a fechadura pode falhar',
          },
        },
        {
          id: 'testar',
          title: 'Teste os três jeitos de abrir',
          text: 'Abra pelo interfone, pelo botão de saída e pela chave, com o porteiro desligado. Feche o portão sem força: a lingueta chanfrada deve entrar sozinha e travar.',
        },
      ],
    },
  ],
});
