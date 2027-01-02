/**
 * Lesson 37.11: the command parser of the workshop, in TypeScript with the
 * same behavior as the C version the student writes, plus seven versions with
 * one classic bug each. Pure; tested in m37.test.ts.
 *
 * Protocol: one command per line, at most 32 characters, words separated by
 * spaces. LIGA n, DESLIGA n, PWM n p (p = 0 to 100), STATUS, AJUDA; n = 1 to 4.
 */

export type Defeito =
  'nenhum' | 'indice' | 'atoi' | 'cr' | 'linha-longa' | 'espacos' | 'pwm-8-bits' | 'resposta-curta';

export const MAX_LINHA = 32;
export const CANAIS = 4;

export interface Placa {
  ligado: boolean[];
  pwm: number[];
  reinicios: number;
}

export function placaNova(): Placa {
  return { ligado: Array(CANAIS).fill(false), pwm: Array(CANAIS).fill(0), reinicios: 0 };
}

export interface Saida {
  placa: Placa;
  linhas: { kind: 'out' | 'err' | 'sys'; text: string }[];
}

const out = (text: string) => ({ kind: 'out' as const, text });
const err = (text: string) => ({ kind: 'err' as const, text });

/** strtol-like: whole token must be a decimal number. */
function numero(tok: string | undefined, d: Defeito): number | undefined {
  if (tok === undefined) return undefined;
  if (d === 'atoi') {
    const m = /^-?\d+/.exec(tok);
    return m ? Number(m[0]) : 0; // atoi devolve 0 quando não é número
  }
  return /^\d+$/.test(tok) ? Number(tok) : undefined;
}

function status(p: Placa, d: Defeito): string {
  const s = p.ligado.map((on, i) => `C${i + 1}=${on ? 'LIG' : 'DES'}:${p.pwm[i]}%`).join(' ');
  return d === 'resposta-curta' ? s.slice(0, 15) : s;
}

/** What the board answers to one line typed in the terminal. */
export function tratarLinha(linha: string, placa: Placa, d: Defeito, crlf = false): Saida {
  const p: Placa = { ligado: [...placa.ligado], pwm: [...placa.pwm], reinicios: placa.reinicios };
  let texto = crlf ? `${linha}\r` : linha;

  if (texto.length > MAX_LINHA) {
    if (d === 'linha-longa') {
      return {
        placa: { ...placaNova(), reinicios: p.reinicios + 1 },
        linhas: [
          { kind: 'sys', text: '[a placa reiniciou: causa HardFault]' },
          { kind: 'sys', text: 'Parser pronto. Digite AJUDA.' },
        ],
      };
    }
    return { placa: p, linhas: [err('ERRO linha longa')] };
  }
  if (d !== 'cr') texto = texto.replace(/\r$/, '');

  const partes = d === 'espacos' ? texto.split(' ') : texto.split(' ').filter((x) => x !== '');
  const [cmdRaw, a1, a2] = partes;
  const cmd = (cmdRaw ?? '').toUpperCase();
  if (cmd === '') return { placa: p, linhas: [] };

  const canal = (): number | undefined => {
    const n = numero(a1, d);
    if (n === undefined) return undefined;
    if (d === 'indice') return n >= 1 && n <= CANAIS + 1 ? n : undefined;
    return n >= 1 && n <= CANAIS ? n : undefined;
  };

  /** Writes canal n; n = 5 in the buggy version lands on pwm[0], the neighbor in RAM. */
  const setLigado = (n: number, v: boolean) => {
    if (n === CANAIS + 1) p.pwm[0] = v ? 1 : 0;
    else p.ligado[n - 1] = v;
  };

  switch (cmd) {
    case 'AJUDA':
      return {
        placa: p,
        linhas: [out('LIGA n | DESLIGA n | PWM n p | STATUS   (n = 1 a 4, p = 0 a 100)')],
      };
    case 'STATUS':
      return { placa: p, linhas: [out(status(p, d))] };
    case 'LIGA':
    case 'DESLIGA': {
      const n = canal();
      if (n === undefined) return { placa: p, linhas: [err('ERRO canal invalido')] };
      setLigado(n, cmd === 'LIGA');
      return { placa: p, linhas: [out('OK')] };
    }
    case 'PWM': {
      const n = canal();
      if (n === undefined) return { placa: p, linhas: [err('ERRO canal invalido')] };
      let v = numero(a2, d);
      if (v === undefined) return { placa: p, linhas: [err('ERRO valor invalido')] };
      if (d === 'pwm-8-bits') v = v % 256; // guardou em uint8_t antes de conferir
      if (v > 100) return { placa: p, linhas: [err('ERRO valor invalido')] };
      if (n === CANAIS + 1) return { placa: p, linhas: [out('OK')] };
      p.pwm[n - 1] = v;
      return { placa: p, linhas: [out('OK')] };
    }
    default:
      return { placa: p, linhas: [err('ERRO comando desconhecido')] };
  }
}

export interface Caso {
  placa: number;
  defeito: Exclude<Defeito, 'nenhum'>;
  queixa: string;
  /** Diagnosis options; the right one first (the widget shuffles). */
  opcoes: { texto: string; certo?: boolean; porque: string }[];
  /** The terminal sends CR LF, like some Windows terminals. */
  crlf?: boolean;
}

export const CASOS: Caso[] = [
  {
    placa: 1,
    defeito: 'indice',
    queixa: 'Depois que alguém digitou LIGA 5, o canal 1 ficou com um PWM de 1 %.',
    opcoes: [
      {
        texto: 'O teste do canal aceita 1 a 5 (usa <= CANAIS + 1) e a escrita cai no vetor vizinho',
        certo: true,
        porque:
          'O canal 5 não existe; gravar ligado[4] escreve no byte seguinte na RAM, que é pwm[0].',
      },
      {
        texto: 'O comando PWM está com a conta errada',
        porque: 'Ninguém mandou PWM; o valor mudou por causa do LIGA 5.',
      },
      {
        texto: 'Ruído na serial trocou um byte',
        porque: 'A placa respondeu OK ao LIGA 5, que deveria ser recusado.',
      },
    ],
  },
  {
    placa: 2,
    defeito: 'atoi',
    queixa: 'PWM 2 abc responde OK e o canal 2 vai a 0 %. PWM 2 50x vira 50 %.',
    opcoes: [
      {
        texto: 'A conversão usa atoi, que devolve 0 sem avisar quando o texto não é número',
        certo: true,
        porque: 'Use strtol e confira se o ponteiro de fim chegou ao fim do texto.',
      },
      {
        texto: 'O buffer da linha é pequeno',
        porque: 'A linha é curta; o problema é aceitar lixo como número.',
      },
      {
        texto: 'O canal está errado',
        porque: 'O canal 2 é válido; o valor é que não foi conferido.',
      },
    ],
  },
  {
    placa: 3,
    defeito: 'cr',
    crlf: true,
    queixa:
      'Funciona no terminal do Linux. No terminal do Windows, tudo responde ERRO comando desconhecido ou ERRO canal invalido.',
    opcoes: [
      {
        texto: 'O terminal manda \\r\\n e o parser não tira o \\r do fim da linha',
        certo: true,
        porque:
          '"STATUS\\r" não é igual a "STATUS". Remova \\r e \\n antes de separar as palavras.',
      },
      {
        texto: 'O baud rate está errado',
        porque: 'Com baud errado as respostas chegariam ilegíveis, não como ERRO.',
      },
      {
        texto: 'O Windows manda os comandos em minúsculas',
        porque: 'O parser converte para maiúsculas; o problema é um caractere invisível.',
      },
    ],
  },
  {
    placa: 4,
    defeito: 'linha-longa',
    queixa: 'Quando alguém cola um texto comprido no terminal, a placa reinicia.',
    opcoes: [
      {
        texto:
          'A linha é copiada para um vetor de 33 bytes sem conferir o tamanho, e o estouro corrompe a pilha',
        certo: true,
        porque:
          'Confira o tamanho a cada byte; ao passar de 32, descarte até o fim da linha e responda ERRO linha longa.',
      },
      {
        texto: 'O watchdog está com tempo curto demais',
        porque: 'O reinício só acontece com linhas longas, e a causa registrada é HardFault.',
      },
      {
        texto: 'A fonte da placa cai quando chegam muitos bytes',
        porque: 'Receber bytes não muda o consumo de forma importante.',
      },
    ],
  },
  {
    placa: 5,
    defeito: 'espacos',
    queixa: 'PWM 3 40 funciona. PWM  3 40, com dois espaços, responde ERRO canal invalido.',
    opcoes: [
      {
        texto: 'O separador de palavras gera uma palavra vazia entre dois espaços seguidos',
        certo: true,
        porque:
          'Pule espaços repetidos ao separar (strtok faz isso, ou um laço que ignora palavras vazias).',
      },
      { texto: 'O canal 3 está com defeito', porque: 'Com um espaço só, o mesmo canal funciona.' },
      { texto: 'A linha passou de 32 caracteres', porque: 'Tem 11 caracteres.' },
    ],
  },
  {
    placa: 6,
    defeito: 'pwm-8-bits',
    queixa: 'PWM 1 300 responde OK e o canal fica em 44 %. PWM 1 150 dá erro, como deveria.',
    opcoes: [
      {
        texto: 'O valor é guardado num uint8_t antes de conferir a faixa, e 300 vira 44',
        certo: true,
        porque: 'Confira a faixa no tipo largo (uint32_t) e só depois guarde no tipo pequeno.',
      },
      { texto: 'O PWM do hardware só vai até 44 %', porque: 'Outros valores até 100 funcionam.' },
      { texto: 'A serial troca dígitos', porque: 'É sempre 44 para 300: é conta, não ruído.' },
    ],
  },
  {
    placa: 7,
    defeito: 'resposta-curta',
    queixa: 'STATUS responde só o começo, C1=DES:0% C2=DE, e para.',
    opcoes: [
      {
        texto: 'O vetor da resposta é pequeno e o snprintf cortou o texto',
        certo: true,
        porque:
          'O snprintf protegeu a memória, mas o retorno dele, que mostraria o corte, não foi conferido.',
      },
      {
        texto: 'O buffer circular de recepção está cheio',
        porque: 'A recepção funciona; o problema é na resposta.',
      },
      {
        texto: 'Os canais 2 a 4 estão desligados no hardware',
        porque: 'O texto para no meio de uma palavra; é corte, não estado.',
      },
    ],
  },
];
