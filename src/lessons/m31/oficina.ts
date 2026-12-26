/**
 * Lesson 31.10: a home station for weather satellites at 137 MHz (V dipole,
 * coaxial cable, USB SDR receiver and a computer with prediction and
 * decoding software), with one fault each. Readings are typical of this
 * station, as the lesson says.
 */

export interface StationCheck {
  id: string;
  label: string;
  /** Result on a working station. */
  normal: string;
}

export const CHECKS: StationCheck[] = [
  {
    id: 'previsao',
    label: 'Ver a previsão da passagem no programa',
    normal: 'Passagem às 9h40, de 13 minutos, com elevação máxima de 62°',
  },
  {
    id: 'relogio',
    label: 'Comparar o relógio do computador com a hora oficial',
    normal: 'Diferença de menos de 1 segundo',
  },
  {
    id: 'antena',
    label: 'Olhar a antena e o que está em volta dela',
    normal:
      'Dipolo em V na horizontal, braços de 53 cm abertos a 120°, céu livre em quase toda a volta',
  },
  {
    id: 'cabo',
    label: 'Medir o cabo coaxial com o multímetro, desligado nas duas pontas',
    normal: 'Vivo e malha com continuidade de ponta a ponta, sem curto entre eles',
  },
  {
    id: 'piso',
    label: 'Ligar e desligar a antena do receptor, olhando o piso de ruído',
    normal: 'O piso de ruído sobe uns 3 dB com a antena ligada',
  },
  {
    id: 'espectro',
    label: 'Olhar o espectro durante a passagem',
    normal: 'Sinal do satélite uns 15 dB acima do ruído, escorregando alguns kHz com o Doppler',
  },
  {
    id: 'frequencia',
    label: 'Conferir a frequência sintonizada com a lista de satélites',
    normal: 'A mesma da lista para o satélite desta passagem',
  },
  {
    id: 'fm',
    label: 'Olhar o espectro de 88 MHz a 108 MHz',
    normal: 'Rádios FM visíveis, sem a luz de saturação do receptor',
  },
  {
    id: 'filtro',
    label: 'Pôr o filtro rejeita-FM entre a antena e o receptor',
    normal: 'Nada muda no sinal do satélite',
  },
  {
    id: 'ruido',
    label: 'Ligar o notebook na bateria e desligar os carregadores do cômodo',
    normal: 'Nada muda',
  },
];

export interface StationFault {
  id: string;
  label: string;
  symptom: string;
  results: Record<string, string>;
  explanation: string;
}

export const FAULTS: StationFault[] = [
  {
    id: 'cabo-aberto',
    label: 'Vivo do cabo solto no conector da antena',
    symptom: 'Só ruído em todas as passagens, até nas mais altas. Na semana passada funcionava.',
    results: {
      cabo: 'O vivo não tem continuidade: abre no conector do lado da antena',
      piso: 'O piso de ruído não muda com a antena ligada ou desligada',
      espectro: 'Só ruído, nem sinal do satélite nem das rádios FM',
      fm: 'Nenhuma rádio FM, só ruído',
    },
    explanation:
      'Se o piso de ruído não sobe ao ligar a antena, nada está chegando ao receptor. O cabo aberto no conector, que balança com o vento, é o suspeito número um. Refaça o conector e proteja-o da chuva com fita autofusão.',
  },
  {
    id: 'saturacao',
    label: 'Receptor saturado pelas rádios FM',
    symptom:
      'O espectro fica cheio de picos que não deveriam estar ali, e o satélite aparece fraco e embolado.',
    results: {
      espectro: 'Picos espalhados que não andam com o Doppler; o satélite mal aparece entre eles',
      fm: 'Rádios FM muito fortes e a luz de saturação acesa: a torre fica a 1 km',
      filtro: 'Os picos falsos somem e o satélite aparece limpo',
    },
    explanation:
      'O receptor SDR barato não aguenta sinais muito fortes perto da frequência que escuta: eles se misturam dentro dele e criam picos falsos. O filtro rejeita-FM, ou um ganho menor, devolve a recepção.',
  },
  {
    id: 'frequencia',
    label: 'Frequência errada para este satélite',
    symptom: 'Às vezes recebe, às vezes não, e a falha muda de satélite para satélite.',
    results: {
      frequencia:
        'O programa está fixo numa frequência; o satélite desta passagem usa outra da lista',
      espectro: 'Sinal forte, mas longe do centro, fora da faixa que o demodulador olha',
    },
    explanation:
      'Cada satélite transmite numa frequência, e às vezes o operador muda. O sinal está lá, mas fora da faixa que o programa demodula. Confira a lista atualizada antes de cada passagem.',
  },
  {
    id: 'obstrucao',
    label: 'Antena encostada no prédio, que bloqueia um lado do céu',
    symptom:
      'Algumas passagens saem perfeitas; outras, com a mesma elevação, saem cortadas no meio.',
    results: {
      antena:
        'Dipolo preso no parapeito, junto da parede do prédio vizinho, que tapa todo o lado leste',
      espectro: 'Sinal bom enquanto o satélite está a oeste; some quando ele passa para o leste',
    },
    explanation:
      'Na faixa de 137 MHz, um prédio de concreto tira dezenas de decibéis. A antena precisa de céu livre, de preferência no ponto mais alto e aberto que der para alcançar com segurança.',
  },
  {
    id: 'passagem-baixa',
    label: 'Passagem baixa demais',
    symptom: 'A imagem sai curta e cheia de falhas, mesmo com tudo ligado direito.',
    results: {
      previsao: 'Passagem às 14h05, de 6 minutos, com elevação máxima de 9°',
      espectro: 'Sinal fraco, aparecendo e sumindo perto do ruído',
    },
    explanation:
      'Com só 9° de elevação, o satélite fica longe, rente ao horizonte, atrás de prédios e árvores. A estação está boa: escolha passagens acima de uns 30°.',
  },
  {
    id: 'ruido-local',
    label: 'Ruído de fonte chaveada no cômodo',
    symptom: 'O espectro tem um pente de picos e um piso de ruído alto; o satélite mal aparece.',
    results: {
      espectro: 'Piso de ruído alto, com picos a cada poucos kHz; o satélite fica no limite',
      piso: 'O piso sobe uns 12 dB com a antena ligada',
      ruido: 'O piso cai uns 10 dB e o satélite aparece limpo',
    },
    explanation:
      'Carregadores e fontes chaveadas baratas espalham ruído em várias faixas, e o cabo da antena passando ao lado capta. Afaste a antena e o cabo, use ferrite no cabo da fonte ou troque a fonte.',
  },
  {
    id: 'relogio',
    label: 'Relógio do computador atrasado',
    symptom:
      'Na hora marcada não aparece nada. Uma vez, o sinal sumiu logo depois de começar a gravar.',
    results: {
      relogio: 'O relógio do computador está 11 minutos atrasado',
      espectro: 'Na hora prevista pelo computador, só ruído: o satélite já passou',
    },
    explanation:
      'A previsão usa a hora do computador. Um computador sem internet, com a bateria do relógio fraca, atrasa e grava depois que o satélite já foi embora. Sincronize a hora antes da passagem.',
  },
];

export const result = (fault: StationFault, check: string) =>
  fault.results[check] ?? CHECKS.find((c) => c.id === check)!.normal;
