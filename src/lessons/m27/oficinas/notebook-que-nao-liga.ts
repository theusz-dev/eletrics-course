/**
 * Lesson 27.10: a laptop that does not turn on, from the customer's
 * complaint to the delivery. USB-C or barrel-jack chargers, battery out.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'notebook-que-nao-liga',
  title: 'Diagnosticar um notebook que não liga',
  summary:
    'Do carregador à imagem na tela: confirme a queixa, siga a energia na ordem em que ela aparece na placa, ache a etapa que falta, troque a peça certa e teste antes de entregar.',
  safety: 'baixa-tensao',
  duration: '1 a 3 horas, sem contar a espera por peças',
  tools: [
    'Medidor USB-C de tensão e corrente, ou amperímetro em série com o carregador de pino',
    'Multímetro com modo diodo de três casas',
    'Fonte de bancada de até 20 V com limite de corrente',
    'Câmera térmica ou breu',
    'Microscópio, estação de ar quente e ferro de ponta fina',
    'Chaves de precisão, espátulas de plástico e pulseira antiestática',
    'Programador de memória para a BIOS, com garra para o chip',
  ],
  materials: [
    'Esquema e mapa da placa do modelo exato (confira o código impresso na placa)',
    'Um carregador bom, compatível, para teste',
    'Um pente de memória bom, compatível, para teste',
    'Álcool isopropílico, fluxo, malha e solda',
  ],
  sections: [
    {
      title: 'Antes de abrir',
      steps: [
        {
          id: 'queixa',
          title: 'Ouça a queixa e confirme o sintoma',
          text: [
            'Pergunte o que aconteceu antes: queda, líquido, tempestade, troca de carregador, atualização. Cada resposta aponta para uma parte da placa.',
            'Confirme você mesmo: o LED de carga acende? O ventilador gira? Há algum som, luz no teclado, piscadas do LED?',
          ],
        },
        {
          id: 'carregador',
          title: 'Teste o carregador e o cabo',
          text: 'Com o medidor USB-C entre o carregador e o notebook, veja se o carregador passa para a tensão alta (tipicamente 20 V). Teste também com um carregador bom.',
          measure: {
            what: 'Tensão e corrente do carregador, com o notebook em espera',
            expected:
              'Típico: 20 V e poucas dezenas de miliampères. Se ficar em 5 V e 0 A, o carregador não reconheceu o notebook: teste com outro antes de abrir.',
          },
        },
      ],
    },
    {
      title: 'Abrir com segurança',
      steps: [
        {
          id: 'abrir',
          title: 'Abra e desconecte a bateria',
          text: 'Solte a tampa de baixo e, antes de qualquer outra coisa, desconecte o cabo da bateria. Alguns modelos têm a bateria colada: não a dobre nem fure.',
          warning:
            'Bateria de notebook tem várias células de lítio em série. Se estiver estufada, quente ou com cheiro, isole-a num recipiente de metal e não a use para testes.',
        },
        {
          id: 'olhar',
          title: 'Olhe a placa no microscópio',
          text: 'Procure corrosão, peças queimadas ou estufadas, conectores tortos, sinais de conserto anterior e líquido seco. Fotografe tudo antes de mexer.',
        },
      ],
    },
    {
      title: 'Seguir a energia',
      steps: [
        {
          id: 'curto',
          title: 'Meça a linha de entrada para o terra',
          text: 'Sem carregador e sem bateria, meça a resistência e o modo diodo da linha que sai do circuito de carga (VSYS, PPBUS ou parecido, conforme o esquema).',
          measure: {
            what: 'Resistência da linha de entrada para o terra',
            expected:
              'Sobe devagar até alguns quiloohms, enquanto os capacitores carregam. Abaixo de 1 Ω e parada é curto: siga a aula de curto.',
          },
        },
        {
          id: 'vsys',
          title: 'Com o carregador, meça a linha de entrada',
          measure: {
            what: 'Tensão na linha de entrada',
            expected:
              'Típico: perto da tensão da bateria cheia, cerca de 12,6 V numa bateria de três células, ou a do carregador, conforme o modelo.',
          },
        },
        {
          id: 'alw',
          title: 'Meça as linhas sempre ligadas',
          text: 'Elas alimentam o controlador embarcado (EC), que espera o botão. Os nomes mais comuns são +3VALW e +5VALW.',
          measure: {
            what: '+3VALW e +5VALW, com o carregador e sem apertar o botão',
            expected:
              'Típico: 3,3 V e 5 V. Se faltar, confira o modo diodo delas e o pino de habilitação do regulador.',
          },
        },
        {
          id: 'botao',
          title: 'Confira o sinal do botão no EC',
          measure: {
            what: 'Sinal do botão liga, apertando',
            expected: 'Fica em 3,3 V e vai a 0 V enquanto o botão está apertado.',
          },
        },
        {
          id: 'apertar',
          title: 'Aperte o botão e observe a corrente',
          text: 'Com o medidor USB-C ou a fonte de bancada no lugar do carregador, observe a corrente nos primeiros 20 segundos.',
          measure: {
            what: 'Corrente depois do botão',
            expected:
              'Típico: sobe em degraus e oscila enquanto o sistema carrega, com a tela acendendo. Corrente parada num valor fixo aponta para BIOS ou processador; liga e desliga em ciclos aponta para memória.',
          },
          tip: 'Anote a corrente a cada etapa. Comparar com um notebook bom do mesmo modelo é o atalho mais rápido.',
        },
        {
          id: 'memoria',
          title: 'Teste a memória e a BIOS antes da placa',
          text: [
            'Limpe os contatos do pente com álcool isopropílico e teste com um pente bom.',
            'Se as linhas sobem e a corrente para num valor fixo, grave de novo a BIOS com o programador, usando o arquivo do modelo exato. Guarde antes uma cópia do conteúdo original.',
          ],
        },
      ],
    },
    {
      title: 'Consertar e entregar',
      steps: [
        {
          id: 'consertar',
          title: 'Troque a peça e meça antes de ligar',
          text: 'Depois de trocar, meça de novo em modo diodo a linha consertada e faça a primeira ligação com limite de corrente baixo.',
        },
        {
          id: 'testar',
          title: 'Teste com a bateria e por tempo',
          text: 'Reconecte a bateria. Deixe ligado por pelo menos uma hora, com carga de trabalho, e confira a carga da bateria, o teclado, as portas USB, o som e a câmera.',
        },
        {
          id: 'relatorio',
          title: 'Escreva o relatório',
          items: [
            'Queixa do cliente e o que foi confirmado na bancada',
            'Medidas principais, antes e depois',
            'Peça trocada e por quê',
            'Teste final e o tempo em funcionamento',
          ],
        },
      ],
    },
  ],
});
