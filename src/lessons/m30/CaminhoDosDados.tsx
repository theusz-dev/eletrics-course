/*
 * Lesson 30.1: follow a message from the phone to the operator's central
 * office, one stretch at a time, and see what carries the bits in each.
 */
import { useId, useState } from 'react';
import { HOPS, SIGNAL_LABEL } from './caminho';
import '../m00/widget.css';
import './m30.css';

export default function CaminhoDosDados() {
  const titleId = useId();
  const [at, setAt] = useState(0);
  const hop = HOPS[at]!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Do celular à central</p>
        <h3 className="lw__title" id={titleId}>
          Siga uma mensagem pela rede
        </h3>
        <p className="lw__lead">
          Toque em cada trecho, ou avance um por um. A cor da borda diz o que leva os bits: roxo é
          rádio, laranja é eletricidade e vermelho é luz.
        </p>
      </div>
      <div className="lw__body">
        <div className="m30__caminho">
          {HOPS.map((h, i) => (
            <button
              key={h.id}
              type="button"
              className="m30__hop"
              data-sinal={h.signal}
              aria-pressed={i === at}
              onClick={() => setAt(i)}
            >
              <strong>
                {i + 1}. {h.label}
              </strong>
              <span>{SIGNAL_LABEL[h.signal]}</span>
            </button>
          ))}
        </div>
        <div className="m30__card" aria-live="polite" data-trecho={hop.id}>
          <h4>
            {at + 1}. {hop.label}
          </h4>
          <dl className="m30__dl">
            <dt>Meio</dt>
            <dd>{hop.medium}</dd>
            <dt>Sinal</dt>
            <dd data-sinal-texto>{SIGNAL_LABEL[hop.signal]}</dd>
            <dt>Distância</dt>
            <dd>{hop.distance}</dd>
            <dt>Atraso típico</dt>
            <dd>{hop.delay}</dd>
          </dl>
          <p>{hop.text}</p>
        </div>
        <div className="lw__controls">
          <button
            type="button"
            className="lw__btn"
            disabled={at === 0}
            onClick={() => setAt(at - 1)}
          >
            Trecho anterior
          </button>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={at === HOPS.length - 1}
            onClick={() => setAt(at + 1)}
          >
            Próximo trecho
          </button>
        </div>
      </div>
    </section>
  );
}
