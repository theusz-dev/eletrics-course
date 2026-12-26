/**
 * Lesson 33.10: the micro hydro plant of a farm (32 m of head, 25 L/s,
 * PVC penstock, small Pelton turbine driving a 4-pole synchronous generator
 * by belt, 220 V and 60 Hz, an electronic load controller with a 4,8 kW
 * ballast of heating elements) with one fault each. The student runs checks,
 * reads the results and names the fault. Readings are typical, as the lesson
 * says.
 */

export interface PlantCheck {
  id: string;
  label: string;
  /** Result on a plant in good order. */
  normal: string;
}

export const CHECKS: PlantCheck[] = [
  {
    id: 'grade',
    label: 'Olhar a tomada d’água e a grade',
    normal: 'Grade limpa, água passando por cima da soleira',
  },
  {
    id: 'tubo',
    label: 'Andar ao longo da tubulação',
    normal: 'Sem vazamento; o respiro da parte alta está livre',
  },
  {
    id: 'manometro-parado',
    label: 'Manômetro na entrada da turbina, com o registro fechado',
    normal: '3,1 bar, perto dos 32 m de queda',
  },
  {
    id: 'manometro-rodando',
    label: 'Manômetro na entrada da turbina, com a turbina rodando',
    normal: '3,0 bar, firme',
  },
  {
    id: 'rotacao',
    label: 'Tacômetro no eixo da turbina e no do gerador',
    normal: 'Turbina a 900 rpm e gerador a 1.800 rpm, como manda a relação das polias',
  },
  {
    id: 'frequencia',
    label: 'Frequência e tensão no quadro, com a casa quase toda desligada',
    normal: '60 Hz e 220 V',
  },
  {
    id: 'chuveiro',
    label: 'Frequência e tensão no quadro, com o chuveiro ligado',
    normal: '59,8 Hz e 218 V',
  },
  {
    id: 'lastro-corrente',
    label: 'Alicate amperímetro no lastro, com a casa quase toda desligada',
    normal: 'Cerca de 20 A: quase toda a potência vai para o lastro',
  },
  {
    id: 'lastro-ohm',
    label: 'Resistência do lastro, com tudo parado e desligado',
    normal: 'Cerca de 10 Ω',
  },
  {
    id: 'excitacao',
    label: 'Tensão de campo na saída do regulador de tensão do gerador',
    normal: 'Cerca de 30 V CC, estável',
  },
  {
    id: 'mancais',
    label: 'Ouvir os mancais e medir a temperatura deles',
    normal: 'Silenciosos e mornos, uns 40 °C',
  },
];

export interface PlantFault {
  id: string;
  label: string;
  symptom: string;
  /** Results that differ from `normal`. */
  results: Record<string, string>;
  explanation: string;
}

export const FAULTS: PlantFault[] = [
  {
    id: 'lastro-aberto',
    label: 'Resistência do lastro queimada',
    symptom:
      'À noite, com quase tudo desligado, as lâmpadas que ficam acesas queimam, e a geladeira faz um barulho estranho.',
    results: {
      frequencia: '67 Hz e 245 V, subindo devagar',
      chuveiro: '61 Hz e 224 V: com o chuveiro, a carga volta perto do normal',
      'lastro-corrente': 'Zero',
      'lastro-ohm': 'OL: aberto',
      rotacao: 'Turbina a 1.005 rpm e gerador a 2.010 rpm',
    },
    explanation:
      'O controlador mantém os 60 Hz jogando no lastro a potência que a casa não usa. Com a resistência aberta, não há para onde mandar a sobra: a turbina acelera, a frequência e a tensão sobem e os aparelhos ligados sofrem. Com o chuveiro ligado, ele faz o papel do lastro e tudo parece normal.',
  },
  {
    id: 'grade-entupida',
    label: 'Grade da tomada d’água entupida',
    symptom:
      'No fim da tarde, quando alguém liga o chuveiro, as luzes ficam fracas e a geladeira não parte.',
    results: {
      grade: 'Folhas e galhos cobrindo boa parte da grade; a água mal passa',
      'manometro-rodando': '1,6 bar e caindo',
      'lastro-corrente': 'Cerca de 7 A: sobra pouca potência',
      chuveiro: '52 Hz e 185 V',
    },
    explanation:
      'Com a parada, a pressão é a da queda inteira, então o problema não é o nível do rio. Rodando, a pressão cai porque chega menos água do que a turbina pede. Menos água, menos potência: o lastro já recebe pouco com a casa desligada, e o chuveiro passa do que a usina entrega.',
  },
  {
    id: 'correia',
    label: 'Correia frouxa patinando',
    symptom: 'Um chiado agudo quando a geladeira liga, e as luzes tremem nessa hora.',
    results: {
      rotacao: 'Turbina a 900 rpm, mas gerador a 1.690 rpm: menos do que a relação das polias',
      chuveiro: '56 Hz e 205 V, oscilando',
      mancais: 'Mancais normais; a polia do gerador está quente e cheira a borracha',
    },
    explanation:
      'A turbina gira certo e o gerador gira menos do que a relação das polias manda: a correia patina. Nos trancos de carga (partida da geladeira, chuveiro) ela escorrega mais. Esticar a correia, ou trocá-la se estiver vitrificada, resolve.',
  },
  {
    id: 'ar-no-tubo',
    label: 'Ar preso na tubulação',
    symptom: 'A luz pulsa num ritmo lento, de alguns segundos, mesmo sem ninguém mexer em nada.',
    results: {
      tubo: 'O respiro da parte alta está entupido e dá para ouvir um gorgolejo',
      'manometro-rodando': 'Oscila entre 2,3 e 3 bar a cada poucos segundos',
      frequencia: 'Oscila entre 58 e 61 Hz',
      chuveiro: 'Oscila entre 56 e 60 Hz',
    },
    explanation:
      'Uma bolha de ar presa num ponto alto da tubulação diminui e cresce, e a vazão pulsa junto. O controlador não consegue compensar uma pulsação tão grande. Desentupir o respiro (ou instalar um) no ponto alto deixa o ar sair.',
  },
  {
    id: 'sem-excitacao',
    label: 'Gerador sem excitação',
    symptom: 'A turbina gira e faz barulho de sempre, mas não chega energia na casa.',
    results: {
      frequencia: 'Zero volt; o frequencímetro não lê nada',
      chuveiro: 'Zero volt',
      'lastro-corrente': 'Zero',
      excitacao: 'Zero: o fusível do regulador de tensão está aberto',
      rotacao: 'Turbina a 1.500 rpm e gerador a 3.000 rpm: sem carga elétrica, disparou',
    },
    explanation:
      'Sem corrente de campo o gerador não produz tensão, então não há carga nenhuma no eixo e a turbina dispara. Pare a turbina fechando o registro devagar antes de mexer: na disparada, a máquina gira muito acima do normal. Depois troque o fusível e procure o motivo da queima.',
  },
  {
    id: 'sobrecarga',
    label: 'Consumo maior do que a usina entrega',
    symptom:
      'Desde que compraram o segundo chuveiro e a máquina de lavar, a luz fica fraca todo começo de noite.',
    results: {
      chuveiro: '54 Hz e 190 V com os dois chuveiros ligados; o lastro já está em zero',
    },
    explanation:
      'A usina está boa: com a casa desligada tudo é normal e o lastro recebe a sobra. O problema é a soma das cargas no horário de pico, maior do que os cerca de 5 kW que a água dá. Aquecimento solar ou a gás para a água do banho, ou um relé que corta o segundo chuveiro quando a frequência cai, resolvem.',
  },
  {
    id: 'mancal',
    label: 'Mancal gasto',
    symptom: 'Um ronco que vem aumentando há semanas. A energia está normal.',
    results: {
      mancais: 'O mancal do lado da turbina está a 85 °C, roncando e vibrando',
    },
    explanation:
      'A parte elétrica está normal; o ronco e o calor estão num mancal só. Rolamento sem graxa ou com água entrando pelo retentor gasta assim. Trocar antes que ele trave evita quebrar o eixo.',
  },
];

export const result = (fault: PlantFault, check: string) =>
  fault.results[check] ?? CHECKS.find((c) => c.id === check)!.normal;
