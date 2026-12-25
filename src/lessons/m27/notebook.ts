/**
 * Lesson 27.10: the laptop that does not turn on. A generic laptop board
 * with a USB-C charger: the charger IC makes the system line (VSYS, about
 * 12,6 V with a three-cell battery), a dual regulator makes the always-on
 * +3VALW and +5VALW, the embedded controller (EC) waits for the power
 * button and then brings up memory, the processor's VCORE and the rest.
 * Each fault changes some of the checks; the student finds which.
 * The readings are typical; the lesson says so.
 */

export interface LaptopCheck {
  id: string;
  label: string;
  /** Reading on a laptop without this fault. */
  normal: string;
}

export const CHECKS: LaptopCheck[] = [
  {
    id: 'medidor',
    label: 'Medidor USB-C entre o carregador e o notebook, sem apertar o botão',
    normal: '20,0 V e 0,02 A: o carregador combinou 20 V e a placa está em espera',
  },
  {
    id: 'outro',
    label: 'Ligar com outro carregador, que funciona em outro notebook',
    normal: 'Nada muda',
  },
  {
    id: 'ohm',
    label: 'Resistência da VSYS para o terra, sem carregador e sem bateria',
    normal: 'Sobe devagar até passar de 2 kΩ (os capacitores carregando)',
  },
  {
    id: 'vsys',
    label: 'Tensão na VSYS, com o carregador',
    normal: '12,6 V',
  },
  {
    id: 'alw',
    label: 'Tensões das linhas sempre ligadas, +3VALW e +5VALW',
    normal: '+3VALW em 3,3 V e +5VALW em 5,0 V',
  },
  {
    id: 'botao',
    label: 'Sinal do botão liga no EC, apertando o botão',
    normal: 'Fica em 3,3 V e vai a 0 V enquanto o botão está apertado',
  },
  {
    id: 'apertar',
    label: 'Medidor USB-C nos 20 segundos depois de apertar o botão',
    normal: 'Sobe de 0,02 A para 0,4 A, oscila entre 0,6 A e 1,1 A e a tela acende',
  },
  {
    id: 'vcore',
    label: 'Tensão da VCORE (processador) depois de apertar o botão',
    normal: 'Entre 0,7 V e 1,1 V, variando com a carga',
  },
  {
    id: 'memoria',
    label: 'Trocar o pente de memória por um bom',
    normal: 'Nada muda',
  },
  {
    id: 'termica',
    label: 'Câmera térmica na placa, 20 segundos com o carregador e sem apertar o botão',
    normal: 'Placa na temperatura do ambiente',
  },
];

export interface LaptopFault {
  id: string;
  label: string;
  symptom: string;
  results: Record<string, string>;
  explanation: string;
}

export const FAULTS: LaptopFault[] = [
  {
    id: 'carregador',
    label: 'Carregador com defeito',
    symptom: 'O LED de carga não acende e nada acontece ao apertar o botão.',
    results: {
      medidor: '5,0 V e 0,00 A: o carregador não passou para 20 V',
      outro: 'Com o outro carregador, o medidor mostra 20 V e o notebook liga',
      vsys: '0 V',
      alw: '+3VALW em 0 V e +5VALW em 0 V',
      botao: '0 V, apertando ou não',
      apertar: 'Continua em 0,00 A',
      vcore: '0 V',
    },
    explanation:
      'Com outro carregador o notebook liga. O defeito estava fora da placa: comece sempre pelo mais simples e mais barato.',
  },
  {
    id: 'curto',
    label: 'Curto na linha de entrada (VSYS)',
    symptom: 'Não liga, nem carrega. O carregador às vezes estala de leve ao encaixar.',
    results: {
      medidor: '5,0 V e 0,00 A: o carregador não passa para 20 V',
      outro: 'Nada muda',
      ohm: '0,4 Ω e não sobe',
      vsys: '0 V',
      alw: '+3VALW em 0 V e +5VALW em 0 V',
      botao: '0 V, apertando ou não',
      apertar: 'Continua em 0,00 A',
      vcore: '0 V',
      termica:
        'Fria, porque o carregador não entrega 20 V para um curto. Injetando 1 V com limite de 2 A na VSYS, um capacitor perto do conector esquenta',
    },
    explanation:
      'A VSYS tem 0,4 Ω para o terra: curto. Um carregador USB-C bom não passa de 5 V para um aparelho em curto. A injeção de tensão aponta o capacitor; depois de trocá-lo, confira os MOSFETs de entrada.',
  },
  {
    id: 'alw',
    label: 'Regulador das linhas sempre ligadas',
    symptom: 'Carrega a bateria? Não se sabe. O LED do botão não acende.',
    results: {
      medidor: '20,0 V e 0,01 A',
      alw: '+3VALW em 0 V e +5VALW em 0 V, sem curto nas duas',
      botao: '0 V, apertando ou não',
      apertar: 'Continua em 0,01 A',
      vcore: '0 V',
    },
    explanation:
      'A VSYS chega a 12,6 V, mas as linhas sempre ligadas não saem, e elas não estão em curto. Sem +3VALW o EC não tem alimentação e nunca enxerga o botão. Confira a entrada e o pino de habilitação do regulador e, se estiverem certos, troque o regulador.',
  },
  {
    id: 'botao',
    label: 'Botão liga ou o flex dele',
    symptom: 'O LED de carga acende, mas apertar o botão não faz nada.',
    results: {
      botao: 'Fica em 3,3 V, apertando ou não',
      apertar: 'Continua em 0,02 A',
      vcore: '0 V',
    },
    explanation:
      'O EC está alimentado e esperando, mas o sinal do botão nunca vai a 0 V. O aperto não chega: confira o botão, o flex e o conector dele na placa.',
  },
  {
    id: 'bios',
    label: 'BIOS corrompida: regravar o chip da BIOS',
    symptom: 'O ventilador gira por um instante, mas a tela fica preta.',
    results: {
      apertar: 'Sobe para 0,45 A e fica parada aí, sem oscilar',
      vcore: '0,9 V, parada',
      memoria: 'Nada muda',
    },
    explanation:
      'Todas as linhas sobem, o processador recebe a VCORE e a corrente para num valor fixo: ele não consegue ler o programa de partida. Grave de novo o chip da BIOS com um programador, usando o arquivo do modelo exato da placa.',
  },
  {
    id: 'memoria',
    label: 'Memória RAM',
    symptom:
      'Liga, o ventilador gira, a tela fica preta e ele reinicia sozinho a cada poucos segundos.',
    results: {
      apertar: 'Sobe para 0,7 A, cai para 0,05 A depois de uns 8 s e repete, sem parar',
      vcore: 'Aparece e some junto com a corrente',
      memoria: 'Com outro pente, o notebook liga e mostra a imagem',
    },
    explanation:
      'O processador testa a memória logo depois de ligar e reinicia quando ela falha. Limpe os contatos do pente com álcool isopropílico e teste com outro pente antes de mexer na placa.',
  },
];

export function result(fault: LaptopFault, check: string): string {
  return fault.results[check] ?? CHECKS.find((c) => c.id === check)!.normal;
}
