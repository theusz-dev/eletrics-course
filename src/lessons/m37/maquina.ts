/**
 * Lesson 37.9: the gate central of lesson 12.2 as a table of transitions in
 * C, each row with a pointer to the action function that returns the next
 * state. Same behavior as the module 12 diagram, without the error state.
 */

export type Estado = 'FECHADO' | 'ABRINDO' | 'ABERTO' | 'FECHANDO' | 'PARADO';
export type Evento =
  'EV_COMANDO' | 'EV_FIM_ABERTO' | 'EV_FIM_FECHADO' | 'EV_PAUSA' | 'EV_FOTOCELULA';
export type Acao =
  'abrir' | 'parar_aberto' | 'parar' | 'fechar_se_livre' | 'parar_fechado' | 'retomar';

export interface Linha {
  estado: Estado;
  evento: Evento;
  acao: Acao;
}

export const TABELA: readonly Linha[] = [
  { estado: 'FECHADO', evento: 'EV_COMANDO', acao: 'abrir' },
  { estado: 'ABRINDO', evento: 'EV_FIM_ABERTO', acao: 'parar_aberto' },
  { estado: 'ABRINDO', evento: 'EV_COMANDO', acao: 'parar' },
  { estado: 'ABERTO', evento: 'EV_COMANDO', acao: 'fechar_se_livre' },
  { estado: 'ABERTO', evento: 'EV_PAUSA', acao: 'fechar_se_livre' },
  { estado: 'FECHANDO', evento: 'EV_FIM_FECHADO', acao: 'parar_fechado' },
  { estado: 'FECHANDO', evento: 'EV_FOTOCELULA', acao: 'abrir' },
  { estado: 'FECHANDO', evento: 'EV_COMANDO', acao: 'abrir' },
  { estado: 'PARADO', evento: 'EV_COMANDO', acao: 'retomar' },
];

export interface Central {
  estado: Estado;
  /** Last movement, so a stopped gate knows which way to go. */
  ultimo: 'abrir' | 'fechar';
  feixeLivre: boolean;
}

export const INICIO: Central = { estado: 'FECHADO', ultimo: 'fechar', feixeLivre: true };

function run(acao: Acao, c: Central): Central {
  switch (acao) {
    case 'abrir':
      return { ...c, estado: 'ABRINDO', ultimo: 'abrir' };
    case 'parar_aberto':
      return { ...c, estado: 'ABERTO' };
    case 'parar':
      return { ...c, estado: 'PARADO' };
    case 'fechar_se_livre':
      return c.feixeLivre
        ? { ...c, estado: 'FECHANDO', ultimo: 'fechar' }
        : { ...c, estado: 'ABERTO' };
    case 'parar_fechado':
      return { ...c, estado: 'FECHADO' };
    case 'retomar':
      if (c.ultimo === 'abrir')
        return c.feixeLivre ? { ...c, estado: 'FECHANDO', ultimo: 'fechar' } : c;
      return { ...c, estado: 'ABRINDO', ultimo: 'abrir' };
  }
}

export interface Passo {
  central: Central;
  /** Index of the table row used, or -1 when the event is ignored. */
  linha: number;
}

/** What `maquina_tratar(evento)` does: search the table, call the action. */
export function tratar(c: Central, evento: Evento): Passo {
  const linha = TABELA.findIndex((l) => l.estado === c.estado && l.evento === evento);
  if (linha < 0) return { central: c, linha };
  return { central: run(TABELA[linha]!.acao, c), linha };
}

const pad = (s: string, n: number) => s.padEnd(n, ' ');

/** The C listing; row k of the table is on line TABLE_FIRST_LINE + k. */
export const TABLE_FIRST_LINE = 11;
/** Line of the call through the function pointer. */
export const CALL_LINE = TABLE_FIRST_LINE + TABELA.length + 5;

export const MAQUINA_C = [
  'typedef estado_t (*acao_t)(void);   /* ponteiro para função */',
  '',
  'typedef struct {',
  '    estado_t estado;',
  '    evento_t evento;',
  '    acao_t   acao;                    /* devolve o próximo estado */',
  '} transicao_t;',
  '',
  'static const transicao_t tabela[] = {',
  '    /* estado       evento             ação            */',
  ...TABELA.map(
    (l) => `    { ${pad(l.estado + ',', 10)} ${pad(l.evento + ',', 16)} ${pad(l.acao, 15)} },`,
  ),
  '};',
  '',
  'void maquina_tratar(evento_t ev) {',
  '    for (size_t i = 0; i < N_ELEMENTOS(tabela); i++) {',
  '        if (tabela[i].estado == estado && tabela[i].evento == ev) {',
  '            estado = tabela[i].acao();   /* chama pelo ponteiro */',
  '            return;',
  '        }',
  '    }',
  '    /* nenhuma linha: o evento é ignorado neste estado */',
  '}',
].join('\n');
