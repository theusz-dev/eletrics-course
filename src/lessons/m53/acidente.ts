/**
 * Lesson 53.1: the Therac-25 accidents (1985 to 1987) told as a chain of
 * barriers with holes (the "Swiss cheese" model of James Reason). The
 * accident reaches the patient only when every barrier has a hole; closing
 * any one of them would have stopped it. Facts from the investigation by
 * Nancy Leveson and Clark Turner (IEEE Computer, 1993).
 */

export interface Barreira {
  id: string;
  nome: string;
  /** What the hole was in the Therac-25. */
  furo: string;
  /** What this barrier would have done if it had worked. */
  teriaFeito: string;
}

export const BARREIRAS: Barreira[] = [
  {
    id: 'analise',
    nome: 'Análise de riscos',
    furo: 'A análise do fabricante tratou o software como se não falhasse: os erros considerados eram de peças, não de código.',
    teriaFeito:
      'Uma análise que considerasse falhas de software teria exigido uma proteção independente para a dose alta e testes dirigidos a ela.',
  },
  {
    id: 'hardware',
    nome: 'Trava de hardware',
    furo: 'Os modelos anteriores tinham travas eletromecânicas que impediam o feixe forte sem o alvo na frente. No Therac-25 elas foram retiradas, e só o software vigiava.',
    teriaFeito:
      'Uma chave que conferisse a posição do prato giratório teria bloqueado o feixe forte, qualquer que fosse o estado do software, como nos modelos antigos.',
  },
  {
    id: 'codigo',
    nome: 'Projeto do código',
    furo: 'Tarefas concorrentes trocavam dados por variáveis compartilhadas sem proteção. Se a operadora corrigisse o modo em poucos segundos, a máquina ficava com a configuração velha. Um contador de 1 byte, que dava a volta a cada 256 passagens, pulava outra verificação.',
    teriaFeito:
      'Um projeto com dados protegidos e uma conferência final do estado antes de liberar o feixe teria recusado a configuração incoerente.',
  },
  {
    id: 'testes',
    nome: 'Testes',
    furo: 'O código veio em parte dos modelos anteriores, onde as travas de hardware escondiam os mesmos defeitos. A combinação de software e máquina nova foi pouco testada, e nunca com uma operadora rápida.',
    teriaFeito:
      'Testes do sistema completo, com sequências rápidas de edição e condições de corrida provocadas, teriam reproduzido a falha antes do primeiro paciente.',
  },
  {
    id: 'interface',
    nome: 'Interface com a operadora',
    furo: 'A tela mostrava só "MALFUNCTION 54", sem explicação no manual. Mensagens de erro eram tão comuns que a operadora podia apertar P para continuar, e apertava.',
    teriaFeito:
      'Uma mensagem clara, que parasse a máquina e exigisse a assistência, teria evitado as doses repetidas em vários pacientes.',
  },
  {
    id: 'relatos',
    nome: 'Relatos e investigação',
    furo: 'Depois dos primeiros casos, o fabricante disse que a máquina não podia causar aquilo. Cada hospital achava que seu caso era único.',
    teriaFeito:
      'Um sistema de relato de incidentes levado a sério teria juntado os casos e parado as máquinas em 1985, antes das mortes de 1986.',
  },
];

export interface Evento {
  quando: string;
  texto: string;
  /** Barrier whose hole this event shows. */
  barreira: string;
}

export const EVENTOS: Evento[] = [
  {
    quando: '1982',
    texto:
      'A máquina chega ao mercado. O software controla tudo e as travas de hardware dos modelos anteriores saem do projeto.',
    barreira: 'hardware',
  },
  {
    quando: '1983',
    texto:
      'A análise de segurança do fabricante lista falhas de peças e trata o computador como confiável.',
    barreira: 'analise',
  },
  {
    quando: '1985',
    texto:
      'Três pacientes recebem doses muito acima da prescrita, em Marietta (EUA), Hamilton (Canadá) e Yakima (EUA). O fabricante não consegue reproduzir o problema e responde que a máquina não poderia causá-lo.',
    barreira: 'relatos',
  },
  {
    quando: 'Mar. 1986',
    texto:
      'Em Tyler (EUA), a operadora digita o modo errado e corrige em poucos segundos. A tela mostra "MALFUNCTION 54" e ela aperta P para continuar. O paciente sente o choque do feixe e morre meses depois.',
    barreira: 'interface',
  },
  {
    quando: 'Abr. 1986',
    texto:
      'Outro paciente morre em Tyler. O físico do hospital reproduz a falha digitando rápido: é uma condição de corrida entre a edição na tela e a preparação da máquina.',
    barreira: 'codigo',
  },
  {
    quando: 'Jan. 1987',
    texto:
      'Em Yakima, um segundo defeito: o contador de 1 byte volta a zero no momento em que a operadora aperta um botão, e uma verificação é pulada. Outra dose altíssima.',
    barreira: 'testes',
  },
  {
    quando: '1987',
    texto:
      'A FDA, agência dos EUA, declara a máquina defeituosa. O fabricante corrige o software e volta a pôr travas de hardware.',
    barreira: 'relatos',
  },
];

/** The accident happens only if every barrier has a hole. */
export function acidente(fechadas: ReadonlySet<string>): {
  acontece: boolean;
  paradoEm?: Barreira;
} {
  const paradoEm = BARREIRAS.find((b) => fechadas.has(b.id));
  return paradoEm ? { acontece: false, paradoEm } : { acontece: true };
}
