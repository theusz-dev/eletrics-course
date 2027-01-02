/*
 * Lesson 52.1: eight situations; the student decides whether the reverse
 * engineering job can go on, and sees why.
 */
import { useId, useState } from 'react';
import { CASOS_LIMITE, VEREDITOS, type Veredito } from './limites';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

export default function PodeOuNaoPode() {
  const titleId = useId();
  const [resp, setResp] = useState<Record<string, Veredito>>({});
  const certos = CASOS_LIMITE.filter((c) => resp[c.id] === c.certo).length;
  const feitos = Object.keys(resp).length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Casos para decidir</p>
        <h3 className="lw__title" id={titleId}>
          Pode ou não pode?
        </h3>
        <p className="lw__lead">
          Oito pedidos que chegam a quem trabalha com firmware. Para cada um, decida antes de ler a
          explicação.
        </p>
      </div>
      <div className="lw__body">
        <div className="re__cards">
          {CASOS_LIMITE.map((c) => {
            const r = resp[c.id];
            return (
              <fieldset key={c.id} className="re__card lw__group" data-caso={c.id}>
                <legend className="lw__legend">{c.titulo}</legend>
                <p>{c.situacao}</p>
                <div className="lw__choices">
                  {VEREDITOS.map((v) => (
                    <label key={v.id} className="lw__choice">
                      <input
                        type="radio"
                        name={`caso-${c.id}`}
                        checked={r === v.id}
                        onChange={() => setResp((x) => ({ ...x, [c.id]: v.id }))}
                      />
                      {v.texto}
                    </label>
                  ))}
                </div>
                {r && (
                  <p
                    className={`lw__status ${r === c.certo ? 'lw__status--ok' : 'lw__status--danger'}`}
                    data-veredito={r === c.certo ? 'certo' : 'errado'}
                    aria-live="polite"
                  >
                    <span className="lw__status-dot" aria-hidden="true" />
                    {r === c.certo
                      ? 'Isso. '
                      : `A resposta é "${VEREDITOS.find((v) => v.id === c.certo)!.texto}". `}
                    {c.porque}
                  </p>
                )}
              </fieldset>
            );
          })}
        </div>
        <p className="lw__note" data-placar>
          {feitos === 0
            ? 'Nenhum caso respondido ainda.'
            : `${certos} de ${feitos} respondidos certos, de ${CASOS_LIMITE.length} casos.`}
        </p>
      </div>
    </section>
  );
}
