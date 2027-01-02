/**
 * Lesson 48.2: a queue push protected by a critical section, in C with
 * manual __disable_irq/__enable_irq and in C++ with an RAII guard. A new
 * early return was added by a colleague; in C it forgets to turn the
 * interrupts back on.
 */

export type Versao = 'c' | 'raii';
export type Caminho = 'normal' | 'cheia' | 'invalido';

export const CAMINHOS: readonly { id: Caminho; nome: string; descricao: string }[] = [
  { id: 'normal', nome: 'Valor 42, fila com espaço', descricao: 'o caminho que todo mundo testa' },
  { id: 'cheia', nome: 'Fila cheia', descricao: 'o caminho de erro que já existia' },
  {
    id: 'invalido',
    nome: 'Valor 0 (inválido)',
    descricao: 'o retorno antecipado que um colega acrescentou semana passada',
  },
];

export const CODIGO: Record<Versao, string> = {
  c: `bool fila_colocar(uint32_t v) {
    __disable_irq();              // desliga as interrupções
    if (v == 0) {                 // novo: recusa valor inválido
        return false;
    }
    if (tam >= 16) {
        __enable_irq();
        return false;
    }
    fila[tam++] = v;
    __enable_irq();               // religa
    return true;
}`,
  raii: `bool fila_colocar(uint32_t v) {
    SecaoCritica trava;           // o construtor desliga
    if (v == 0) {                 // novo: recusa valor inválido
        return false;
    }
    if (tam >= 16) {
        return false;
    }
    fila[tam++] = v;
    return true;
}                                 // o destrutor religa, sempre`,
};

export const CLASSE = `class SecaoCritica {
public:
    SecaoCritica()  { __disable_irq(); }
    ~SecaoCritica() { __enable_irq(); }
    SecaoCritica(const SecaoCritica &) = delete;             // não copia
    SecaoCritica &operator=(const SecaoCritica &) = delete;
};`;

export interface Passo {
  linha: number;
  texto: string;
}

export interface Execucao {
  passos: Passo[];
  /** Lines of the listing that ran, for highlighting. */
  linhas: number[];
  retorno: boolean;
  /** Are interrupts enabled when the function returns? */
  irqLigadas: boolean;
}

export function executar(versao: Versao, caminho: Caminho): Execucao {
  const p: Passo[] = [];
  const raii = versao === 'raii';
  p.push({
    linha: 2,
    texto: raii
      ? 'SecaoCritica(): cpsid i, interrupções desligadas'
      : '__disable_irq(): cpsid i, interrupções desligadas',
  });
  p.push({ linha: 3, texto: caminho === 'invalido' ? 'v == 0: verdadeiro' : 'v == 0: falso' });
  let retorno: boolean;
  let irq = false;
  if (caminho === 'invalido') {
    p.push({ linha: 4, texto: 'return false' });
    retorno = false;
  } else {
    p.push({
      linha: 6,
      texto: caminho === 'cheia' ? 'tam >= 16: verdadeiro' : 'tam >= 16: falso (tam = 3)',
    });
    if (caminho === 'cheia') {
      if (!raii) {
        p.push({ linha: 7, texto: '__enable_irq(): cpsie i' });
        irq = true;
      }
      p.push({ linha: raii ? 7 : 8, texto: 'return false' });
      retorno = false;
    } else {
      p.push({ linha: raii ? 9 : 10, texto: 'fila[3] = 42; tam = 4' });
      if (!raii) {
        p.push({ linha: 11, texto: '__enable_irq(): cpsie i' });
        irq = true;
      }
      p.push({ linha: raii ? 10 : 12, texto: 'return true' });
      retorno = true;
    }
  }
  if (raii) {
    p.push({ linha: 11, texto: '~SecaoCritica(): cpsie i, interrupções religadas' });
    irq = true;
  }
  return { passos: p, linhas: p.map((x) => x.linha), retorno, irqLigadas: irq };
}

/** What the board does in the next second when interrupts stayed off. */
export const CONSEQUENCIAS = [
  'O SysTick para de contar: millis() fica congelado e todo atraso vira espera eterna.',
  'A serial continua recebendo bytes no hardware, mas ninguém os tira do registrador: overrun.',
  'O botão e o sensor param de ser lidos pelas interrupções.',
  'Se houver watchdog (38.9), a placa reinicia sem deixar pista do motivo.',
];

/** Bytes of code of each version, compiled with -Os for Cortex-M4. */
export const BYTES_DE_CODIGO: Record<Versao, number> = { c: 36, raii: 34 };
