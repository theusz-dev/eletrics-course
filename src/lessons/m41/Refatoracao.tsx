/*
 * Lesson 41.9: refactor a single-file firmware step by step, in the order the
 * student picks, and see whether a behaviour change slips through.
 */
import { useId, useState } from 'react';
import { STEPS, START, apply, available, initial, verdict } from './refatoracao';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

export default function Refatoracao() {
  const titleId = useId();
  const [s, setS] = useState(initial);
  const v = verdict(s);
  const m = s.metrics;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Refatoração</p>
        <h3 className="lw__title" id={titleId}>
          Do main.c gigante às camadas
        </h3>
        <p className="lw__lead">
          Seis passos de refatoração, na ordem que você escolher. O comportamento do produto não
          pode mudar. Um dos passos muda sem ninguém perceber, a não ser que algo esteja vigiando.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Linhas em main.c</span>
            <strong data-linhas={m.mainLines}>
              {formatNumber(m.mainLines, 0)} <small>de {formatNumber(START.mainLines, 0)}</small>
            </strong>
          </p>
          <p className="emb__tile">
            <span>Variáveis globais</span>
            <strong>{m.globals}</strong>
          </p>
          <p className="emb__tile">
            <span>Arquivos</span>
            <strong>{m.files}</strong>
          </p>
          <p className="emb__tile">
            <span>Testes no computador</span>
            <strong>{m.tests}</strong>
          </p>
        </div>
        <div className="m41__cols">
          {STEPS.map((st) => {
            const done = s.done.includes(st.id);
            const can = available(s, st.id);
            return (
              <div key={st.id} className="m41__card" data-passo={st.id}>
                <h4>{st.label}</h4>
                <p className="m41__muted">{st.does}</p>
                <button
                  type="button"
                  className="lw__btn"
                  disabled={!can}
                  onClick={() => setS((x) => apply(x, st.id))}
                >
                  {done ? 'Feito' : can ? 'Fazer este passo' : 'Precisa de outro passo antes'}
                </button>
              </div>
            );
          })}
        </div>
        <pre className="m41__log" tabIndex={0} aria-label="Histórico da refatoração" data-log>
          {s.log.length ? s.log.join('\n') : 'Nenhum passo ainda.'}
        </pre>
        <p
          className={`lw__status ${v === 'sucesso' ? 'lw__status--ok' : v === 'regressao' ? 'lw__status--danger' : 'lw__status--warn'}`}
          aria-live="polite"
          data-veredito={v}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {v === 'andamento'
              ? `${s.done.length} de ${STEPS.length} passos feitos.`
              : v === 'sucesso'
                ? 'Mesmo comportamento, código em camadas, 38 testes vigiando. Os testes pegaram a mudança de arredondamento antes de ela sair.'
                : 'O código ficou bonito, mas a temperatura agora arredonda para baixo: o termostato liga 0,01 °C mais tarde, e ninguém viu. Recomece escrevendo os testes primeiro.'}
          </span>
        </p>
        <button type="button" className="lw__btn" onClick={() => setS(initial())}>
          Recomeçar
        </button>
      </div>
    </section>
  );
}
