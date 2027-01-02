/**
 * Lesson 45.3: unit tests for the command parser of workshop 37.11, run on
 * the computer against the reference version and the seven buggy ones. The
 * parser itself is the M37 model, imported as is. Pure; tested in m45.test.ts.
 */
import { CASOS, placaNova, tratarLinha, type Defeito } from '../m37/parser';

export interface TesteUnitario {
  id: string;
  /** Lines sent to the parser, in order; the last answer is checked. */
  envia: string[];
  /** The terminal ends each line with \r\n instead of \n. */
  crlf?: boolean;
  espera: string;
  /** Tests on the "happy path" only, the ones a first suite usually has. */
  caminhoFeliz?: boolean;
  /** What the test protects, in one sentence. */
  protege: string;
}

export const TESTES: TesteUnitario[] = [
  {
    id: 'test_liga_responde_ok',
    envia: ['LIGA 1'],
    espera: 'OK',
    caminhoFeliz: true,
    protege: 'O comando básico funciona.',
  },
  {
    id: 'test_pwm_50_responde_ok',
    envia: ['PWM 2 50'],
    espera: 'OK',
    caminhoFeliz: true,
    protege: 'Um PWM válido é aceito.',
  },
  {
    id: 'test_comando_desconhecido',
    envia: ['PISCA 1'],
    espera: 'ERRO comando desconhecido',
    caminhoFeliz: true,
    protege: 'Comandos que não existem são recusados.',
  },
  {
    id: 'test_canal_5_recusado',
    envia: ['LIGA 5'],
    espera: 'ERRO canal invalido',
    protege: 'O limite superior do canal (o erro de "um a mais").',
  },
  {
    id: 'test_pwm_com_letras_recusado',
    envia: ['PWM 2 abc'],
    espera: 'ERRO valor invalido',
    protege: 'Texto que não é número não vira 0 sem aviso.',
  },
  {
    id: 'test_pwm_300_recusado',
    envia: ['PWM 1 300'],
    espera: 'ERRO valor invalido',
    protege: 'Valores acima de 255, que cabem no teste mas não no uint8_t.',
  },
  {
    id: 'test_aceita_crlf',
    envia: ['LIGA 1'],
    crlf: true,
    espera: 'OK',
    protege: 'Terminais que terminam a linha com \\r\\n.',
  },
  {
    id: 'test_espacos_repetidos',
    envia: ['PWM  3 40'],
    espera: 'OK',
    protege: 'Dois espaços seguidos entre as palavras.',
  },
  {
    id: 'test_linha_longa_descartada',
    envia: ['LIGA 1 ' + 'X'.repeat(40)],
    espera: 'ERRO linha longa',
    protege: 'Linhas maiores que o buffer.',
  },
  {
    id: 'test_status_completo',
    envia: ['LIGA 2', 'PWM 2 75', 'STATUS'],
    espera: 'C1=DES:0% C2=LIG:75% C3=DES:0% C4=DES:0%',
    protege: 'A resposta inteira do STATUS, sem corte.',
  },
];

export const SUITE_INICIAL = TESTES.filter((t) => t.caminhoFeliz).map((t) => t.id);

export interface Resultado {
  passou: boolean;
  obtido: string;
}

/** Runs one test against one version of the parser. */
export function rodar(t: TesteUnitario, d: Defeito): Resultado {
  let placa = placaNova();
  let ultima = '';
  for (const linha of t.envia) {
    const s = tratarLinha(linha, placa, d, t.crlf);
    if (s.placa.reinicios > placa.reinicios) {
      return {
        passou: false,
        obtido: 'o programa de teste abortou: AddressSanitizer: stack-buffer-overflow',
      };
    }
    placa = s.placa;
    ultima = s.linhas.at(-1)?.text ?? '';
  }
  return { passou: ultima === t.espera, obtido: ultima };
}

/** Defects (of the seven) that at least one test of the suite catches. */
export function defeitosPegos(ids: readonly string[]): Defeito[] {
  const suite = TESTES.filter((t) => ids.includes(t.id));
  return CASOS.map((c) => c.defeito).filter((d) => suite.some((t) => !rodar(t, d).passou));
}

/** The test as the student would write it in C with Unity. */
export function codigoDoTeste(t: TesteUnitario): string {
  const fim = t.crlf ? '\\r\\n' : '\\n';
  const envios = t.envia.map((l) => {
    const texto = l.length > 24 ? `${l.slice(0, 7)}" LINHA_DE_40_X "` : l;
    return `    enviar("${texto}${fim}");`;
  });
  return [
    `void ${t.id}(void) {`,
    ...envios,
    `    TEST_ASSERT_EQUAL_STRING("${t.espera}", ultima_resposta);`,
    '}',
  ].join('\n');
}

/** Unity's one-line report for a test. */
export function linhaDoUnity(t: TesteUnitario, r: Resultado, linha: number): string {
  if (r.passou) return `test/test_parser.c:${linha}:${t.id}:PASS`;
  if (r.obtido.startsWith('o programa'))
    return `test/test_parser.c:${linha}:${t.id}:FAIL: ${r.obtido}`;
  return `test/test_parser.c:${linha}:${t.id}:FAIL: Expected '${t.espera}' Was '${r.obtido}'`;
}
