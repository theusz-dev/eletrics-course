/**
 * Lesson 30.10: six homes where the internet is slow or drops. A 500 Mb/s
 * fiber plan, a GPON ONU, a separate Wi-Fi router. Each fault changes some
 * of the checks; the student finds which. Readings are typical.
 */

export interface NetCheck {
  id: string;
  label: string;
  normal: string;
}

export const NET_CHECKS: NetCheck[] = [
  { id: 'leds', label: 'Olhar as luzes da ONU', normal: 'Power e PON acesas fixas; LOS apagada' },
  {
    id: 'potencia',
    label: 'Potência óptica recebida (menu da ONU ou medidor)',
    normal: '−19,8 dBm, estável',
  },
  {
    id: 'cabo',
    label: 'Teste de velocidade com notebook no cabo, direto no roteador',
    normal: '480 Mb/s de download e 250 Mb/s de upload',
  },
  { id: 'link', label: 'Velocidade negociada da porta de rede', normal: '1.000 Mb/s, full-duplex' },
  {
    id: 'wifi-perto',
    label: 'Teste de velocidade no Wi-Fi, a 2 m do roteador',
    normal: '420 Mb/s em 5 GHz',
  },
  {
    id: 'wifi-longe',
    label: 'Sinal e velocidade do Wi-Fi no cômodo da queixa',
    normal: '−61 dBm em 5 GHz e 230 Mb/s',
  },
  {
    id: 'canais',
    label: 'Aplicativo analisador de Wi-Fi (redes vizinhas e canais)',
    normal: 'Sua rede no canal 36 (5 GHz) e no canal 6 (2,4 GHz); poucas vizinhas fortes',
  },
  {
    id: 'testador',
    label: 'Testador de cabo no cabo do notebook',
    normal: 'Os 8 LEDs acendem em ordem, de 1 a 8',
  },
  {
    id: 'fonte',
    label: 'Fonte da ONU com o multímetro e o registro de reinícios',
    normal: '12,1 V; nenhum reinício no registro da ONU',
  },
  {
    id: 'conector',
    label: 'Inspecionar e limpar o conector do cordão óptico',
    normal: 'Conector limpo, sem riscos; a potência não muda depois da limpeza',
  },
  {
    id: 'vfl',
    label: 'Caneta de luz vermelha (VFL) no drop, desde a caixa do poste',
    normal: 'A luz vermelha aparece só na ponta: nenhum vazamento no caminho',
  },
];

export interface NetFault {
  id: string;
  label: string;
  symptom: string;
  results: Record<string, string>;
  explanation: string;
}

export const NET_FAULTS: NetFault[] = [
  {
    id: 'dobra',
    label: 'Drop dobrado na fachada',
    symptom: 'A internet cai várias vezes por dia, principalmente quando venta, e volta sozinha.',
    results: {
      leds: 'A LOS pisca em vermelho de vez em quando, e a PON apaga junto',
      potencia: '−27,9 dBm, oscilando entre −26 e −30 dBm',
      cabo: '470 Mb/s quando a conexão está de pé',
      'wifi-perto': '400 Mb/s em 5 GHz quando a conexão está de pé',
      'wifi-longe': '−60 dBm em 5 GHz e 220 Mb/s, quando a conexão está de pé',
      vfl: 'Brilho vermelho forte no grampo da fachada, onde o drop faz uma dobra apertada',
    },
    explanation:
      'A potência chega perto do limite de −28 dBm e oscila com o vento, porque a dobra no grampo deixa a luz escapar. A caneta mostra o ponto. Refaça a ancoragem com curva aberta.',
  },
  {
    id: 'conector',
    label: 'Conector óptico sujo',
    symptom: 'Desde que a ONU mudou de lugar na estante, a internet cai à noite.',
    results: {
      leds: 'A LOS pisca em vermelho de vez em quando',
      potencia: '−27,6 dBm',
      cabo: '470 Mb/s quando a conexão está de pé',
      conector:
        'Poeira e uma mancha de gordura no conector verde do cordão. Depois de limpar, a potência sobe para −20,4 dBm',
      vfl: 'Nenhum ponto de luz no drop; um pouco de vermelho escapa na conexão da ONU',
    },
    explanation:
      'A perda está na ponta: o conector foi tocado ou ficou sem tampa na mudança. Limpe com o limpador próprio, inspecione e só então reconecte.',
  },
  {
    id: 'par',
    label: 'Cabo de rede com um par rompido',
    symptom: 'O plano é de 500 Mb/s, mas nenhum teste no notebook passa de 95 Mb/s, nem no cabo.',
    results: {
      cabo: '94 Mb/s de download e 93 Mb/s de upload',
      link: '100 Mb/s, full-duplex',
      testador: 'Os LEDs 1, 2, 3, 4, 5 e 6 acendem; o 7 e o 8 não',
    },
    explanation:
      'Pelo Wi-Fi a velocidade passa de 400 Mb/s; no cabo, trava em 94. A porta negociou 100 Mb/s porque o par marrom (7-8) está aberto, e o 100 Mb/s só usa os pinos 1, 2, 3 e 6. Troque ou refaça o cabo.',
  },
  {
    id: 'distante',
    label: 'Cômodo longe demais do roteador',
    symptom:
      'Na sala está tudo bem, mas no quarto dos fundos o vídeo trava e o celular cai para os dados móveis.',
    results: {
      'wifi-longe': '−84 dBm em 5 GHz; o celular troca para 2,4 GHz, com −75 dBm e 9 Mb/s',
    },
    explanation:
      'O cabo e o Wi-Fi perto do roteador estão ótimos: a internet chega bem. O problema é a distância e as paredes até o quarto. Mude o roteador para o centro da casa ou ponha um ponto mesh no meio do caminho.',
  },
  {
    id: 'canal',
    label: 'Canal de 2,4 GHz congestionado',
    symptom:
      'O Wi-Fi fica lento à noite em todos os cômodos, até ao lado do roteador. O notebook no cabo continua rápido.',
    results: {
      'wifi-perto': '35 Mb/s, variando muito, em 2,4 GHz',
      'wifi-longe': '−58 dBm em 2,4 GHz e 18 Mb/s',
      canais:
        'Catorze redes vizinhas fortes em 2,4 GHz, seis no seu canal 6. A sua rede de 5 GHz está desligada no roteador',
    },
    explanation:
      'O sinal é forte, mas o canal é dividido com seis vizinhos que falam ao mesmo tempo, e à noite todo mundo usa. Ligue a rede de 5 GHz, que tem muito mais canais, e deixe o 2,4 GHz para os aparelhos que só falam nele.',
  },
  {
    id: 'fonte',
    label: 'Fonte da ONU falhando',
    symptom: 'Toda tarde a internet cai por um ou dois minutos e todas as luzes da ONU apagam.',
    results: {
      leds: 'De vez em quando todas as luzes apagam e a ONU reinicia',
      fonte:
        '10,3 V, caindo abaixo de 9 V nos picos; o registro mostra 23 reinícios hoje e a fonte está muito quente',
    },
    explanation:
      'Luzes que apagam todas juntas não são problema de fibra: a ONU perdeu a alimentação. A fonte de 12 V está fraca. Troque por uma de mesma tensão, polaridade e conector, com corrente igual ou maior.',
  },
];

export function netResult(f: NetFault, check: string): string {
  return f.results[check] ?? NET_CHECKS.find((c) => c.id === check)!.normal;
}
