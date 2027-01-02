/*
 * Lesson 45.3: a Unity test suite for the parser of workshop 37.11. Choose
 * which tests are in the suite and which version of the parser to test, run,
 * and see which of the seven bugs the suite would have caught.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { CASOS, type Defeito } from '../m37/parser';
import { SUITE_INICIAL, TESTES, codigoDoTeste, defeitosPegos, linhaDoUnity, rodar } from './testes';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

export default function SuiteDeTestes() {
  const titleId = useId();
  const [suite, setSuite] = useState<string[]>(SUITE_INICIAL);
  const [versao, setVersao] = useState<Defeito>('nenhum');
  const [aberto, setAberto] = useState(TESTES[3]!.id);
  const [rodou, setRodou] = useState(false);

  const ativos = TESTES.filter((t) => suite.includes(t.id));
  const resultados = ativos.map((t, i) => ({ t, r: rodar(t, versao), linha: 20 + i * 6 }));
  const falhas = resultados.filter((x) => !x.r.passou).length;
  const pegos = defeitosPegos(suite);
  const teste = TESTES.find((t) => t.id === aberto)!;

  function alternar(id: string) {
    setRodou(false);
    setSuite((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Testes unitários</p>
        <h3 className="lw__title" id={titleId}>
          A suíte que pega os sete defeitos
        </h3>
        <p className="lw__lead">
          O parser da oficina 37.11 e as sete versões com defeito, agora testados no computador.
          Comece pela suíte do colega, que só testa o caminho feliz, e acrescente testes até pegar
          todos os defeitos.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Testes na suíte</legend>
          <ul className="m45__checks">
            {TESTES.map((t) => (
              <li key={t.id} className="m45__check-row">
                <label className="lw__check">
                  <input
                    type="checkbox"
                    checked={suite.includes(t.id)}
                    onChange={() => alternar(t.id)}
                  />
                  <span>
                    <code>{t.id}</code>
                    <span className="m45__onde"> {t.protege}</span>
                  </span>
                </label>
                <button
                  type="button"
                  className="m45__link"
                  aria-label={`Ver o código de ${t.id}`}
                  aria-pressed={aberto === t.id}
                  onClick={() => setAberto(t.id)}
                >
                  código
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
        <CodeListing code={codigoDoTeste(teste)} label={`Código de ${teste.id}`} />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Versão do parser</span>
            <select
              value={versao}
              onChange={(e) => {
                setVersao(e.target.value as Defeito);
                setRodou(false);
              }}
            >
              <option value="nenhum">Referência (sem defeito)</option>
              {CASOS.map((c) => (
                <option key={c.defeito} value={c.defeito}>
                  Placa {c.placa} da oficina 37.11
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="lw__btn lw__btn--primary m45__self-end"
            onClick={() => setRodou(true)}
          >
            make test
          </button>
        </div>
        {rodou && (
          <div className="emb__term">
            <pre className="emb__term-log" aria-label="Saída dos testes" tabIndex={0} data-saida>
              {resultados.map(({ t, r, linha }) => (
                <span key={t.id} className={r.passou ? undefined : 'emb__err'}>
                  {linhaDoUnity(t, r, linha)}
                  {'\n'}
                </span>
              ))}
              {'\n-----------------------\n'}
              <span className={falhas ? 'emb__err' : 'emb__in'} data-falhas={falhas}>
                {ativos.length} Tests {falhas} Failures 0 Ignored{'\n'}
                {falhas ? 'FAIL' : 'OK'}
              </span>
            </pre>
          </div>
        )}
        <p
          className={`lw__status ${pegos.length === CASOS.length ? 'lw__status--ok' : 'lw__status--warn'}`}
          aria-live="polite"
          data-pegos={pegos.length}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          Esta suíte pegaria {pegos.length} dos {CASOS.length} defeitos da oficina 37.11
          {pegos.length === CASOS.length ? '. Nenhum chega à placa.' : '.'}
        </p>
      </div>
    </section>
  );
}
