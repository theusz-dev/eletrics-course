/**
 * Workshop of lesson 17.1 (`<Workshop id="instalar-ventilador-de-teto" />`):
 * install a ceiling fan with a wall control on an existing ceiling light
 * point, in the safe order. Typical values only; the fan manual wins.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'instalar-ventilador-de-teto',
  title: 'Instalar um ventilador de teto com controle de parede',
  summary:
    'Desligar e confirmar a ausência de tensão, fixar o suporte numa base que aguente o peso, ligar o motor e o controle de parede pelo esquema do fabricante, fechar, balancear e testar as velocidades e o sentido.',
  safety: 'rede',
  duration: '2 a 3 horas, com ajudante',
  tools: [
    'Multímetro com tensão CA (V~) ou detector de tensão, testado numa tomada energizada',
    'Escada firme, da altura certa',
    'Chaves de fenda e Phillips com cabo isolado',
    'Alicate de corte, desencapador e alicate universal',
    'Furadeira com broca para a laje ou o forro, se o suporte precisar de novos furos',
    'Óculos de proteção',
    'Aviso "Não ligue: manutenção" e fita para prender o disjuntor desligado',
  ],
  materials: [
    'Ventilador de teto com controle de parede (mesma tensão da rede: 127 V ou 220 V)',
    'Conectores de alavanca ou bornes para as emendas',
    'Bucha e parafuso, ou gancho, próprios para a laje ou para a estrutura do forro',
    'Fio da mesma bitola do circuito, se for preciso puxar mais um retorno até o interruptor',
  ],
  sections: [
    {
      title: 'Antes de começar',
      steps: [
        {
          id: 'conferir-fios',
          title: 'Conte os fios do ponto do teto e da caixa do interruptor',
          text: [
            'O controle de parede do ventilador (liga, velocidade e às vezes ventilar/exaustar e luz) precisa de mais fios entre a parede e o teto do que um interruptor simples: em geral, um retorno para o motor e outro para a luz, além da fase.',
            'Leia o esquema do manual antes de comprar fio. Se faltar um condutor, ele precisa ser puxado pelo eletroduto. Nunca use o fio terra como condutor de comando.',
          ],
        },
        {
          id: 'conferir-base',
          title: 'Confira se a base aguenta',
          text: 'O ventilador pesa uns 5 kg parado e balança quando gira. O suporte vai preso à laje ou a uma peça da estrutura do forro, nunca só ao gesso ou ao PVC do forro.',
          warning:
            'Ventilador preso só no forro pode cair. Se não houver onde fixar com segurança, chame um profissional.',
        },
      ],
    },
    {
      title: 'Desligar e confirmar',
      steps: [
        {
          id: 'desligar',
          title: 'Desligue o disjuntor do circuito e sinalize o quadro',
          text: 'Desligue o disjuntor da iluminação daquele cômodo (ou o geral, na dúvida), prenda-o com fita e cole o aviso no quadro.',
        },
        {
          id: 'testar-ausencia',
          title: 'Teste o instrumento e confirme a ausência de tensão',
          text: 'Meça uma tomada energizada para saber que o instrumento funciona; depois meça todos os fios do ponto do teto entre si e contra o terra. Confira o instrumento na tomada boa de novo.',
          measure: {
            what: 'Entre todos os fios do ponto do teto',
            expected: '0 V em todas as combinações',
          },
        },
      ],
    },
    {
      title: 'Montar e ligar',
      steps: [
        {
          id: 'suporte',
          title: 'Fixe o suporte e pendure o ventilador',
          text: 'Prenda o suporte com a bucha e o parafuso indicados para a laje. Monte a haste no motor, passe os fios por dentro e pendure o conjunto no suporte pelo apoio esférico ou pelo gancho, com o pino de trava no lugar.',
        },
        {
          id: 'ligar-motor',
          title: 'Ligue o motor e o capacitor pelo esquema do fabricante',
          text: [
            'Os fios que saem do motor (o comum e os dois enrolamentos) e os do capacitor chegam a uma régua de bornes, na canopla ou no copo do motor. Siga as cores do manual.',
            'Os retornos que vêm do controle de parede ligam-se aos fios do motor e da luz; o neutro vai ao comum do motor e à luz; o terra vai ao parafuso de aterramento do suporte.',
          ],
          model: { part: 'ceiling-fan', props: { blades: 4 }, explode: true },
          tip: 'Use conectores de alavanca nas emendas e acomode tudo dentro da canopla sem esmagar fios.',
        },
        {
          id: 'controle',
          title: 'Ligue o controle de parede',
          text: 'Na caixa do interruptor, a fase vai ao borne de entrada do controle, e cada retorno, ao borne marcado (motor, luz). Feche a caixa.',
          warning:
            'Controle de 127 V numa rede de 220 V (ou o contrário) queima o motor ou os capacitores do controle.',
        },
        {
          id: 'pas',
          title: 'Monte as pás e feche a canopla',
          text: 'Parafuse cada pá no seu braço com todos os parafusos, aperte por igual e encaixe a canopla no teto.',
        },
      ],
    },
    {
      title: 'Testar',
      steps: [
        {
          id: 'religar',
          title: 'Religue e teste cada velocidade',
          text: 'Tire o aviso, religue o disjuntor e passe pelas velocidades. Em cada uma, as pás devem acelerar sem zumbido forte. No verão, o sentido "ventilar" empurra o ar para baixo: você sente a brisa embaixo dele.',
          measure: {
            what: 'Corrente do ventilador na velocidade alta (alicate amperímetro no retorno do motor)',
            expected: 'Perto de 0,5 A a 1 A em 127 V (típico; veja a placa do motor)',
          },
        },
        {
          id: 'balancear',
          title: 'Se ele balançar, balanceie',
          text: 'Confira se todas as pás estão na mesma altura (meça do teto até a ponta de cada uma) e reaperte os parafusos. Se continuar balançando, use o kit de balanceamento (um pequeno peso adesivo) seguindo o manual.',
        },
      ],
    },
  ],
});
