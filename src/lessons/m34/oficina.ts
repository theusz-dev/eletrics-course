/**
 * Lesson 34.10: the scoreboard of the workshop (a 4-digit common-cathode
 * seven-segment display, multiplexed by a microcontroller through four NPN
 * transistors and eight 220 Ω resistors, and a 16 × 2 LCD on an I²C
 * adapter, all on 5 V from USB) with one fault each. The student runs checks,
 * reads the results and names the fault. Readings are typical of this
 * scoreboard, as the lesson says.
 */

export interface DisplayCheck {
  id: string;
  label: string;
  /** Result on a working scoreboard. */
  normal: string;
}

export const CHECKS: DisplayCheck[] = [
  {
    id: 'inspecao',
    label: 'Olhar os fios, os resistores e a protoboard',
    normal: 'Um resistor em cada linha de segmento, fios firmes, nada fora do lugar',
  },
  {
    id: 'teste8',
    label: 'Programa de teste: mostrar 8888',
    normal: 'Os quatro dígitos com todos os segmentos, todos com o mesmo brilho',
  },
  {
    id: 'teste1',
    label: 'Comparar o brilho de 1111 com o de 8888',
    normal: 'O mesmo brilho por segmento nos dois',
  },
  {
    id: 'camera',
    label: 'Filmar o placar com o celular em câmera lenta',
    normal: 'Um dígito aceso de cada vez, limpo, sem sombra nos outros',
  },
  {
    id: 'osc',
    label: 'Osciloscópio na base do transistor de um dígito',
    normal: 'Pulsos de 2,5 ms a cada 10 ms: o dígito volta 100 vezes por segundo',
  },
  {
    id: 'cinco',
    label: 'Tensão de 5 V na protoboard com 8888 aceso',
    normal: '4,9 V, firme',
  },
  {
    id: 'diodo',
    label: 'Multímetro no modo diodo em cada segmento, com tudo desligado',
    normal: 'Cada segmento acende fraquinho e marca cerca de 1,8 V',
  },
  {
    id: 'scanner',
    label: 'Programa que procura endereços I²C',
    normal: 'Um dispositivo no endereço 0x27, o mesmo do programa',
  },
  {
    id: 'contraste',
    label: 'Girar devagar o trimpot de contraste do LCD de ponta a ponta',
    normal: 'O texto vai de invisível a nítido e depois a blocos escuros',
  },
];

export interface DisplayFault {
  id: string;
  label: string;
  symptom: string;
  /** Results that differ from `normal`. */
  results: Record<string, string>;
  explanation: string;
}

export const FAULTS: DisplayFault[] = [
  {
    id: 'contraste',
    label: 'Contraste do LCD fora do ponto',
    symptom: 'O LCD acende a luz de fundo, mas não mostra letra nenhuma. O placar de LED funciona.',
    results: {
      contraste: 'Perto do fim do giro o texto aparece, nítido, com o placar certinho',
    },
    explanation:
      'O trimpot do adaptador ajusta a tensão nos cristais. Encostado numa ponta, a tensão fica abaixo do limiar e nenhum ponto escurece. Todo LCD de caracteres novo precisa desse ajuste uma vez.',
  },
  {
    id: 'endereco',
    label: 'Endereço I²C errado no programa',
    symptom: 'O LCD mostra só uma fileira de blocos escuros, gire o que girar.',
    results: {
      scanner: 'Um dispositivo no endereço 0x3F; o programa usa 0x27',
      contraste: 'Só muda a fileira de blocos, de clara a escura; nenhuma letra',
    },
    explanation:
      'A fileira de blocos é o LCD ligado, mas que nunca recebeu o comando de iniciar. Os adaptadores I²C saem de fábrica com endereços diferentes (0x27 e 0x3F são os comuns). O programa falava com um endereço onde não havia ninguém.',
  },
  {
    id: 'fantasma',
    label: 'Troca de dígito sem apagar antes',
    symptom: 'Cada dígito mostra uma sombra fraquinha do número do vizinho.',
    results: {
      camera: 'Logo depois de cada troca, o dígito novo pisca rapidinho o número do anterior',
      teste1: 'Nos 1111, os outros segmentos brilham de leve',
    },
    explanation:
      'O programa liga o dígito seguinte antes de trocar os segmentos, e por alguns microssegundos o dígito novo mostra o número velho. A correção é apagar todos os dígitos, trocar os segmentos e só então ligar o dígito novo.',
  },
  {
    id: 'resistor-comum',
    label: 'Resistor no comum em vez de nos segmentos',
    symptom: 'O 1 brilha forte e o 8 fica apagado. Quanto mais segmentos, mais fraco.',
    results: {
      inspecao: 'Um resistor em cada comum de dígito e nenhum nas linhas de segmento',
      teste1: 'O 1 brilha bem mais que o 8',
      teste8: 'Os quatro dígitos fracos',
    },
    explanation:
      'Com um resistor só no comum, a corrente dele se divide entre os segmentos acesos: com dois segmentos cada um ganha metade, com oito, um oitavo. Cada segmento precisa do próprio resistor.',
  },
  {
    id: 'segmento-aberto',
    label: 'Segmento aberto num dígito',
    symptom: 'No terceiro dígito alguns números saem errados: o 8 parece um A.',
    results: {
      teste8: 'No terceiro dígito falta o segmento de baixo (d)',
      diodo: 'Segmento d do terceiro dígito: não acende e marca OL nos dois sentidos',
    },
    explanation:
      'O LED do segmento d daquele dígito abriu, por excesso de corrente ou solda quente demais. Nos outros dígitos o mesmo segmento acende, então a linha d e o programa estão bons. Só resta trocar o display.',
  },
  {
    id: 'varredura-lenta',
    label: 'Varredura lenta demais',
    symptom: 'O placar cintila e cansa a vista. Fica pior quando o LCD atualiza.',
    results: {
      osc: 'Pulsos de 12 ms a cada 48 ms: só 21 vezes por segundo',
      camera: 'Dá para ver os dígitos acendendo um de cada vez, mesmo sem câmera lenta',
    },
    explanation:
      'O programa escreve no LCD dentro do mesmo laço da varredura, e cada escrita pelo I²C leva milissegundos. A volta completa passou de 10 ms para 48 ms. A varredura vai para uma interrupção de temporizador, que não espera o LCD.',
  },
  {
    id: 'usb-fraca',
    label: 'Cabo ou porta USB fraca',
    symptom: 'Quando o placar mostra números com muitos segmentos, o LCD apaga e volta sem texto.',
    results: {
      cinco: '4,3 V com 8888 aceso; 4,9 V com o placar apagado',
      teste8: 'O brilho cai e o LCD reinicia',
    },
    explanation:
      'Com 8888 aceso, o placar puxa mais de 100 mA de pico. Um cabo fino e comprido derruba a tensão, e o LCD reinicia abaixo de uns 4,5 V. Um cabo bom ou uma fonte de 5 V própria resolve.',
  },
];

export const result = (fault: DisplayFault, check: string) =>
  fault.results[check] ?? CHECKS.find((c) => c.id === check)!.normal;
