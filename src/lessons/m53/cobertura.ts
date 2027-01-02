/**
 * Lesson 53.4: statement, decision, condition and MC/DC coverage of one
 * decision with three conditions:
 *
 *   if (sobretemp || (sensor_falhou && !em_manutencao)) { rele_abrir(); }
 *
 * The 8 possible tests are the rows of the truth table. MC/DC here is the
 * "unique cause" form: for each condition, two tests that differ only in it
 * and give different outcomes. The buggy version forgot the `!`, and only a
 * good set of tests notices.
 */

export const CONDICOES = ['sobretemp', 'sensor_falhou', 'em_manutencao'] as const;
export type Linha = readonly [boolean, boolean, boolean];

export const CODIGO = `void proteger(bool sobretemp, bool sensor_falhou,
              bool em_manutencao)
{
    if (sobretemp || (sensor_falhou && !em_manutencao))
    {
        rele_abrir();
    }
}`;

export const LINHA_IF = 4;
export const LINHA_CORPO = 6;

/** Row i of the truth table: bit 2 is sobretemp, bit 1 sensor_falhou, bit 0 em_manutencao. */
export function linha(i: number): Linha {
  return [(i & 4) !== 0, (i & 2) !== 0, (i & 1) !== 0];
}

export const TODAS = [0, 1, 2, 3, 4, 5, 6, 7];

/** What the requirement asks. */
export function esperado([s, f, m]: Linha): boolean {
  return s || (f && !m);
}

/** The code with the bug: the `!` is missing. */
export function comDefeito([s, f, m]: Linha): boolean {
  return s || (f && m);
}

export interface Par {
  condicao: number;
  a: number;
  b: number;
}

export interface Cobertura {
  /** Statements (lines with code) executed, of 2. */
  instrucoes: number;
  /** Outcomes of the decision seen, of 2. */
  decisoes: number;
  /** True and false values seen for each condition, of 6. */
  condicoes: number;
  /** Conditions shown to affect the outcome by themselves, of 3. */
  mcdc: number;
  pares: (Par | undefined)[];
  /** Tests whose result differs between the right code and the buggy one. */
  revelam: number[];
}

export function cobertura(testes: readonly number[]): Cobertura {
  const rows = testes.map(linha);
  const instrucoes = rows.length === 0 ? 0 : rows.some(esperado) ? 2 : 1;
  const saidas = new Set(rows.map(esperado));
  let condicoes = 0;
  for (let c = 0; c < 3; c++) {
    if (rows.some((r) => r[c])) condicoes++;
    if (rows.some((r) => !r[c])) condicoes++;
  }
  const pares: (Par | undefined)[] = [0, 1, 2].map((c) => {
    const bit = 4 >> c;
    for (const a of testes) {
      const b = a ^ bit;
      if (a < b && testes.includes(b) && esperado(linha(a)) !== esperado(linha(b)))
        return { condicao: c, a, b };
    }
    return undefined;
  });
  return {
    instrucoes,
    decisoes: saidas.size,
    condicoes,
    mcdc: pares.filter(Boolean).length,
    pares,
    revelam: testes.filter((t) => esperado(linha(t)) !== comDefeito(linha(t))),
  };
}

export const PRESETS = [
  { id: 'um', nome: 'Um teste só', testes: [4] },
  { id: 'decisao', nome: 'Verdadeiro e falso', testes: [4, 0] },
  { id: 'condicoes', nome: 'Cada condição nos dois valores', testes: [7, 0] },
  { id: 'mcdc', nome: 'MC/DC mínimo', testes: [0, 4, 2, 3] },
];
