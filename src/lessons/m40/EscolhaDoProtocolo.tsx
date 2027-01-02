/*
 * Lesson 40.1: five design situations; pick the protocol for each.
 */
import { useId, useState } from 'react';
import { PROTOCOLOS, SITUACOES, type Protocolo } from './escolha';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

export default function EscolhaDoProtocolo() {
  const titleId = useId();
  const [picks, setPicks] = useState<Record<string, Protocolo>>({});
  const right = SITUACOES.filter((s) => picks[s.id] === s.certo).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Protocolos</p>
        <h3 className="lw__title" id={titleId}>
          Qual protocolo para cada caso?
        </h3>
        <p className="lw__lead">
          Cinco situações de projeto. Escolha o protocolo e leia por que ele serve, ou não serve.
        </p>
      </div>
      <div className="lw__body">
        {SITUACOES.map((s, n) => {
          const pick = picks[s.id];
          return (
            <fieldset key={s.id} className="m40__card" data-situacao={s.id}>
              <legend className="lw__legend">Situação {n + 1}</legend>
              <p>{s.texto}</p>
              <div
                className="emb__tabs"
                role="group"
                aria-label={`Protocolo para a situação ${n + 1}`}
              >
                {(Object.keys(PROTOCOLOS) as Protocolo[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="lw__btn"
                    aria-pressed={pick === p}
                    onClick={() => setPicks((x) => ({ ...x, [s.id]: p }))}
                  >
                    {PROTOCOLOS[p]}
                  </button>
                ))}
              </div>
              {pick && (
                <p
                  className={`lw__status ${pick === s.certo ? 'lw__status--ok' : 'lw__status--warn'}`}
                  aria-live="polite"
                  data-certo={pick === s.certo ? 'sim' : 'nao'}
                >
                  <span className="lw__status-dot" aria-hidden="true" />
                  {pick === s.certo
                    ? `Isso. ${s.porque}`
                    : (s.outros[pick] ??
                      `Não é a melhor escolha aqui. Pense no número de dispositivos, na distância e na velocidade.`)}
                </p>
              )}
            </fieldset>
          );
        })}
        <p className="lw__note" data-acertos={right}>
          Acertos: {right} de {SITUACOES.length}
        </p>
      </div>
    </section>
  );
}
