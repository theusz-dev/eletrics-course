/**
 * Lesson 45.7: a mock technical interview for a junior/mid firmware role. Each
 * question has three options (the right one first; the widget shows them in a
 * fixed shuffled order), the explanation and what the interviewer wants to
 * hear in a spoken answer. Pure; tested in m45.test.ts.
 */

export type Tema = 'C' | 'Hardware' | 'Interrupções' | 'RTOS' | 'Protocolos' | 'Depuração';

export interface Pergunta {
  id: string;
  tema: Tema;
  enunciado: string;
  codigo?: string;
  /** Right option first. */
  opcoes: [string, string, string];
  explicacao: string;
  /** What a good spoken answer covers. */
  resposta: string;
}

export const PERGUNTAS: Pergunta[] = [
  {
    id: 'volatile',
    tema: 'C',
    enunciado: 'Para que serve volatile? Dê dois exemplos de onde ele é obrigatório.',
    opcoes: [
      'Diz ao compilador que o valor pode mudar por fora do código visível, então cada acesso vai à memória: registradores de periférico e variáveis mudadas numa ISR',
      'Deixa a variável protegida contra acesso simultâneo de duas tarefas',
      'Guarda a variável na flash para ela sobreviver ao reset',
    ],
    explicacao:
      'volatile só impede o compilador de guardar o valor num registrador ou apagar acessos. Não torna nada atômico: para isso, seção crítica ou mutex.',
    resposta:
      'Defina em uma frase, dê os dois exemplos (registrador e flag de ISR) e diga espontaneamente que volatile não resolve condição de corrida. Esse último ponto é o que separa quem decorou de quem entendeu.',
  },
  {
    id: 'ponteiro',
    tema: 'C',
    enunciado: 'O que faz esta linha?',
    codigo: '*(volatile uint32_t *)0x40020014 |= (1u << 5);',
    opcoes: [
      'Liga o bit 5 do registrador de 32 bits no endereço 0x40020014, lendo, modificando e escrevendo',
      'Guarda o valor 32 no endereço 0x40020014',
      'Cria um ponteiro chamado 0x40020014 e o aponta para o bit 5',
    ],
    explicacao:
      'Converte o número em ponteiro para um registrador volatile de 32 bits, lê, faz OU com a máscara do bit 5 e escreve de volta.',
    resposta:
      'Leia da direita para a esquerda em voz alta, nomeie o ler-modificar-escrever e comente que, se uma interrupção mexer no mesmo registrador no meio, há risco; por isso muitos chips têm registradores de set e reset atômicos.',
  },
  {
    id: 'endianness',
    tema: 'C',
    enunciado:
      'Num Cortex-M (little endian), uint32_t x = 0x12345678. Qual byte fica no endereço mais baixo?',
    opcoes: ['0x78', '0x12', 'Depende do compilador'],
    explicacao:
      'Little endian guarda o byte menos significativo primeiro. Protocolos de rede costumam usar big endian, por isso existem as funções de conversão.',
    resposta:
      'Responda, e diga como você evita o problema num protocolo: montar e desmontar os bytes com deslocamentos, em vez de copiar a struct inteira.',
  },
  {
    id: 'sizeof',
    tema: 'C',
    enunciado: 'Quanto vale sizeof(s) num Cortex-M?',
    codigo: 'struct { uint8_t a; uint32_t b; uint8_t c; } s;',
    opcoes: ['12', '6', '9'],
    explicacao:
      'b precisa estar alinhado em 4: 3 bytes de preenchimento depois de a, e mais 3 no fim para o tamanho ser múltiplo de 4.',
    resposta:
      'Mostre a conta do preenchimento e proponha a ordem que economiza: b, a, c dá 8 bytes. Se citar packed, diga o custo (acessos desalinhados e mais lentos).',
  },
  {
    id: 'isr',
    tema: 'Interrupções',
    enunciado: 'O que não se deve fazer dentro de uma rotina de interrupção?',
    opcoes: [
      'Esperar (delay, laço de espera), chamar printf ou malloc, ou fazer trabalho longo',
      'Ler um registrador do periférico',
      'Escrever numa variável volatile',
    ],
    explicacao:
      'A ISR deve ser curta: pega o dado, sinaliza e sai. O trabalho pesado vai para o laço principal ou para uma tarefa.',
    resposta:
      'Cite o padrão "a ISR só sinaliza": coloca o byte num buffer circular ou manda uma notificação para uma tarefa. Com RTOS, lembre das funções com final FromISR.',
  },
  {
    id: 'corrida',
    tema: 'Interrupções',
    enunciado:
      'Uma ISR faz contador++. O laço principal faz n = contador; contador = 0; e processa n eventos. Há problema?',
    opcoes: [
      'Sim: se a interrupção entrar entre as duas linhas, um evento se perde; o par precisa de uma seção crítica',
      'Não: no Cortex-M, ler e escrever 32 bits é atômico',
      'Não, desde que contador seja volatile',
    ],
    explicacao:
      'Cada acesso de 32 bits alinhado é atômico num Cortex-M3/M4, mas o par "ler e zerar" não é. volatile garante que os acessos aconteçam, não que o conjunto seja indivisível.',
    resposta:
      'Mostre a janela entre as duas linhas, proponha a seção crítica curta (desligar a interrupção só nesse trecho) ou a troca atômica com LDREX/STREX, e comente que o contador++ da ISR também é ler-modificar-escrever.',
  },
  {
    id: 'inversao',
    tema: 'RTOS',
    enunciado: 'O que é inversão de prioridade?',
    opcoes: [
      'Uma tarefa de alta prioridade espera um recurso preso por uma de baixa, que por sua vez é atrasada por uma de prioridade média',
      'O escalonador roda as tarefas da menor para a maior prioridade',
      'Duas tarefas esperam uma pela outra para sempre',
    ],
    explicacao:
      'A terceira opção é deadlock. A solução clássica para a inversão é a herança de prioridade, que o mutex do FreeRTOS tem (o semáforo binário não).',
    resposta:
      'Descreva os três personagens, cite o caso da sonda Mars Pathfinder (1997) e a herança de prioridade. Diferencie mutex de semáforo.',
  },
  {
    id: 'i2c',
    tema: 'Protocolos',
    enunciado:
      'O barramento I2C não funciona e as duas linhas ficam sempre em 0 V. Primeiro palpite?',
    opcoes: [
      'Faltam os resistores de pull-up, ou um dispositivo está segurando a linha em zero',
      'O baud rate está errado',
      'Os fios MOSI e MISO estão trocados',
    ],
    explicacao:
      'I2C é dreno aberto: ninguém puxa para cima, só os resistores. Baud rate é da UART; MOSI e MISO são do SPI.',
    resposta:
      'Diga como confirmaria: multímetro nas linhas em repouso (devem estar no nível alto), depois analisador lógico para ver se há início de transmissão e ACK.',
  },
  {
    id: 'hardfault',
    tema: 'Depuração',
    enunciado: 'O firmware cai em HardFault de vez em quando. Por onde você começa?',
    opcoes: [
      'Ler o quadro empilhado (PC e LR) e os registradores de falha (CFSR, BFAR) com o depurador, e achar a instrução que falhou',
      'Aumentar o tamanho da pilha e ver se para',
      'Colocar printf em todas as funções',
    ],
    explicacao:
      'O processador guarda onde estava e por que falhou. Aumentar a pilha pode esconder o problema; printf muda o tempo e pode fazê-lo sumir.',
    resposta:
      'Conte o passo a passo da aula 45.2: PC empilhado, CFSR para o tipo, BFAR para o endereço, depois watchpoint para achar quem corrompeu. Se tiver uma história real, conte.',
  },
  {
    id: 'pullup',
    tema: 'Hardware',
    enunciado: 'Um botão liga o pino ao GND. O que falta para a leitura ser confiável?',
    opcoes: [
      'Um pull-up (interno ou externo) e tratamento de repique (debounce)',
      'Um capacitor de 1.000 µF em série com o botão',
      'Nada: o pino lê 1 quando o botão está solto',
    ],
    explicacao:
      'Sem pull-up, o pino fica flutuando e lê ruído. O contato mecânico repica por alguns milissegundos.',
    resposta:
      'Explique a entrada flutuante, diga que o pull-up interno costuma ser de dezenas de kΩ (veja a folha de dados) e mostre debounce por tempo no firmware ou RC com Schmitt trigger.',
  },
];

/** Fixed shuffle so the right option is not always the first (and SSR matches). */
export const ORDEM: [number, number, number][] = [
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 1],
  [1, 2, 0],
  [2, 0, 1],
  [0, 1, 2],
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 1],
  [1, 2, 0],
];

export interface Correcao {
  acertos: number;
  respondidas: number;
  /** Themes with at least one wrong answer, to study again. */
  revisar: Tema[];
}

/** respostas: question index → option index in the ORIGINAL order (0 = right). */
export function corrigir(respostas: Readonly<Record<number, number>>): Correcao {
  let acertos = 0;
  let respondidas = 0;
  const revisar = new Set<Tema>();
  PERGUNTAS.forEach((p, i) => {
    const r = respostas[i];
    if (r === undefined) return;
    respondidas++;
    if (r === 0) acertos++;
    else revisar.add(p.tema);
  });
  return { acertos, respondidas, revisar: [...revisar] };
}
