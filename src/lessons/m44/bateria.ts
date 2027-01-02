/**
 * Lesson 44.4: a pytest suite run against three firmware versions of the
 * command parser of lesson 37.11. Version 1.3.0 brings a regression (PWM 100
 * is refused) that only the parametrized limit test catches. Pure; tested in
 * m44.test.ts.
 */
import { placaNova, tratarLinha, type Placa } from '../m37/parser';

export type Versao = '1.2.0' | '1.3.0' | '1.3.1';

export const VERSOES: { id: Versao; nota: string }[] = [
  { id: '1.2.0', nota: 'a versão que está em campo' },
  { id: '1.3.0', nota: 'candidata a lançamento' },
  { id: '1.3.1', nota: 'com a correção' },
];

/** What changed in 1.3.0, as the developer wrote in the changelog. */
export const MUDANCAS = [
  {
    texto: 'Limite do PWM agora é conferido com uma constante, PWM_MAX, em vez do número 100',
    culpada: true,
    porque:
      'Isso. O código novo ficou "if (p >= PWM_MAX)" em vez de "p > PWM_MAX": o 100 passou a ser recusado. O teste parametrizado do limite pegou exatamente o valor da borda.',
  },
  {
    texto: 'Mensagem de AJUDA reescrita',
    porque: 'test_ajuda passou: a linha ainda começa com "LIGA n", que é o que o teste confere.',
  },
  {
    texto: 'Buffer de recepção da serial aumentado de 64 para 128 bytes',
    porque:
      'Um buffer maior não muda respostas, e test_linha_longa continua passando. O teste que falhou é de valor de PWM.',
  },
];

/** The board as the tests see it: one line in, one line out. */
export function responder(
  v: Versao,
  placa: Placa,
  linha: string,
): { placa: Placa; resposta: string } {
  if (v === '1.3.0') {
    const m = /^PWM\s+(\d+)\s+(\d+)$/i.exec(linha.trim());
    if (m && Number(m[2]) === 100 && Number(m[1]) >= 1 && Number(m[1]) <= 4)
      return { placa, resposta: 'ERRO valor invalido' };
  }
  const s = tratarLinha(linha, placa, 'nenhum');
  return { placa: s.placa, resposta: s.linhas.map((l) => l.text).join(' | ') };
}

export interface Teste {
  /** pytest id, e.g. test_pwm_aceita[100]. */
  id: string;
  /** Lines sent, in order; the last answer is compared. */
  envia: string[];
  espera: string | RegExp;
}

const param = <T>(nome: string, valores: readonly T[], f: (v: T) => Omit<Teste, 'id'>): Teste[] =>
  valores.map((v) => ({ id: `${nome}[${String(v)}]`, ...f(v) }));

export const TESTES: Teste[] = [
  { id: 'test_ajuda', envia: ['AJUDA'], espera: /^LIGA n/ },
  ...param('test_liga_e_desliga', [1, 2, 3, 4], (n) => ({
    envia: [`LIGA ${n}`, 'STATUS'],
    espera: new RegExp(`C${n}=LIG`),
  })),
  ...param('test_canal_invalido', ['0', '5', 'abc'], (c) => ({
    envia: [`LIGA ${c}`],
    espera: 'ERRO canal invalido',
  })),
  ...param('test_pwm_aceita', [0, 50, 100], (p) => ({
    envia: [`PWM 1 ${p}`],
    espera: 'OK',
  })),
  ...param('test_pwm_recusa', [101, 300, -1], (p) => ({
    envia: [`PWM 1 ${p}`],
    espera: 'ERRO valor invalido',
  })),
  {
    id: 'test_status_formato',
    envia: ['STATUS'],
    espera: /^C1=(LIG|DES):\d+% C2=(LIG|DES):\d+% C3=(LIG|DES):\d+% C4=(LIG|DES):\d+%$/,
  },
  { id: 'test_linha_longa', envia: ['X'.repeat(40)], espera: 'ERRO linha longa' },
];

export interface ResultadoTeste {
  id: string;
  passou: boolean;
  recebido: string;
  esperado: string;
  /** Simulated time, ms: 12 ms per line sent. */
  ms: number;
}

/** Runs the suite; the `placa` fixture gives each test a freshly reset board. */
export function rodarBateria(v: Versao): ResultadoTeste[] {
  return TESTES.map((t) => {
    let p = placaNova();
    let recebido = '';
    for (const l of t.envia) {
      const r = responder(v, p, l);
      p = r.placa;
      recebido = r.resposta;
    }
    const passou = typeof t.espera === 'string' ? recebido === t.espera : t.espera.test(recebido);
    return {
      id: t.id,
      passou,
      recebido,
      esperado: typeof t.espera === 'string' ? t.espera : t.espera.source,
      ms: 12 * t.envia.length,
    };
  });
}

/** The lines pytest -v prints. */
export function saidaPytest(v: Versao, rs: readonly ResultadoTeste[]): string[] {
  const linhas = [
    `===== test session starts =====`,
    `firmware da placa: ${v}`,
    `collected ${rs.length} items`,
    '',
  ];
  rs.forEach((r, i) => {
    const pct = Math.round(((i + 1) / rs.length) * 100);
    linhas.push(
      `test_parser.py::${r.id} ${r.passou ? 'PASSED' : 'FAILED'} [${String(pct).padStart(3)}%]`,
    );
  });
  const falhas = rs.filter((r) => !r.passou);
  for (const f of falhas) {
    linhas.push('', `_____ ${f.id} _____`, `>   assert resposta == ${JSON.stringify(f.esperado)}`);
    linhas.push(
      `E   AssertionError: assert ${JSON.stringify(f.recebido)} == ${JSON.stringify(f.esperado)}`,
    );
  }
  const tempo = (rs.reduce((a, r) => a + r.ms, 0) / 1000).toFixed(2);
  const resumo =
    falhas.length > 0
      ? `${falhas.length} failed, ${rs.length - falhas.length} passed in ${tempo}s`
      : `${rs.length} passed in ${tempo}s`;
  linhas.push('', `===== ${resumo} =====`);
  return linhas;
}

export const TESTE_PY = `import pytest
import serial

@pytest.fixture(scope="session")
def porta():
    with serial.Serial("/dev/ttyACM0", 115200, timeout=1) as s:
        yield s                          # a mesma porta para todos os testes

@pytest.fixture
def placa(porta):
    enviar(porta, "REINICIA")           # cada teste começa do zero
    return porta

@pytest.mark.parametrize("p", [0, 50, 100])
def test_pwm_aceita(placa, p):
    assert enviar(placa, f"PWM 1 {p}") == "OK"

@pytest.mark.parametrize("p", [101, 300, -1])
def test_pwm_recusa(placa, p):
    assert enviar(placa, f"PWM 1 {p}") == "ERRO valor invalido"`;
