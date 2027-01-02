/*
 * Lesson 44.4: run the pytest suite against three firmware versions, catch
 * the regression in 1.3.0 and point at the change in the changelog that
 * caused it.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import LogView from './LogView';
import { MUDANCAS, rodarBateria, saidaPytest, TESTE_PY, VERSOES, type Versao } from './bateria';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m44.css';

/** Fixed shuffle so the right answer is not first. */
const ORDEM = [1, 0, 2];

export default function BateriaPytest() {
  const titleId = useId();
  const [v, setV] = useState<Versao>('1.2.0');
  const [rodou, setRodou] = useState<Versao | null>(null);
  const [escolha, setEscolha] = useState<number | null>(null);
  const rs = rodou ? rodarBateria(rodou) : [];
  const falhas = rs.filter((r) => !r.passou).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">pytest</p>
        <h3 className="lw__title" id={titleId}>
          A bateria que pega a regressão
        </h3>
        <p className="lw__lead">
          Dezesseis testes de sistema contra a placa com o parser da aula 37.11. Grave cada versão
          do firmware, rode o pytest e leia o relatório.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Firmware gravado na placa</legend>
          <div className="lw__choices">
            {VERSOES.map((x) => (
              <label key={x.id} className="lw__choice">
                <input
                  type="radio"
                  name={`versao-${titleId}`}
                  checked={v === x.id}
                  onChange={() => setV(x.id)}
                />
                {x.id}&nbsp;<small>({x.nota})</small>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setRodou(v)}>
          Rodar pytest -v
        </button>
        {rodou && (
          <>
            <LogView
              label={`Saída do pytest com o firmware ${rodou}`}
              lines={[
                { kind: 'in', text: '$ pytest -v test_parser.py' },
                ...saidaPytest(rodou, rs).map((text) => ({
                  kind: /FAILED|^E |failed/.test(text) ? ('err' as const) : ('out' as const),
                  text,
                })),
              ]}
            />
            <p
              className={`lw__status ${falhas ? 'lw__status--danger' : 'lw__status--ok'}`}
              aria-live="polite"
              data-falhas={falhas}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {falhas
                ? `Firmware ${rodou}: ${falhas} teste falhou. O CI bloqueia o lançamento.`
                : `Firmware ${rodou}: todos os ${rs.length} testes passaram.`}
            </p>
          </>
        )}
        {rodou === '1.3.0' && (
          <fieldset className="lw__group">
            <legend className="lw__legend">Qual mudança da 1.3.0 causou a falha?</legend>
            <div className="lw__choices lw__choices--stack">
              {ORDEM.map((i) => (
                <label key={i} className="lw__choice">
                  <input
                    type="radio"
                    name={`mudanca-${titleId}`}
                    checked={escolha === i}
                    onChange={() => setEscolha(i)}
                  />
                  {MUDANCAS[i]!.texto}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {rodou === '1.3.0' && escolha !== null && (
          <p
            className={`lw__status ${MUDANCAS[escolha]!.culpada ? 'lw__status--ok' : 'lw__status--danger'}`}
            aria-live="polite"
            data-diagnostico={MUDANCAS[escolha]!.culpada ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {MUDANCAS[escolha]!.culpada ? '' : 'Ainda não. '}
            {MUDANCAS[escolha]!.porque}
          </p>
        )}
        <CodeListing code={TESTE_PY} label="Trecho de test_parser.py" />
      </div>
    </section>
  );
}
