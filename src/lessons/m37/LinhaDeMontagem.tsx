/*
 * Lesson 37.1: the toolchain as an assembly line. Pick a stage and see the
 * command, what goes in, what comes out and the file it makes.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { BLINK_C, STAGES } from './compilacao';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function LinhaDeMontagem() {
  const titleId = useId();
  const [i, setI] = useState(0);
  const s = STAGES[i]!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Do código ao chip</p>
        <h3 className="lw__title" id={titleId}>
          A linha de montagem do firmware
        </h3>
        <p className="lw__lead">
          Um programa que pisca um LED passa por quatro ferramentas antes de chegar à flash. Escolha
          uma etapa e veja o que entra, o que sai e o comando que faz isso.
        </p>
      </div>
      <div className="lw__body">
        <CodeListing code={BLINK_C} label="main.c, o programa escrito pela pessoa" />
        <div className="emb__tabs" role="group" aria-label="Etapa">
          {STAGES.map((st, k) => (
            <button
              key={st.id}
              type="button"
              className="lw__btn"
              aria-pressed={k === i}
              onClick={() => setI(k)}
            >
              {k + 1}. {st.tool}
            </button>
          ))}
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Entra</span>
            <strong>{s.input}</strong>
          </p>
          <p className="emb__tile">
            <span>Sai</span>
            <strong data-saida>{s.output}</strong>
          </p>
        </div>
        <p className="emb__mono emb__scroll" style={{ fontSize: '0.8125rem' }}>
          $ {s.command}
        </p>
        <CodeListing code={s.listing} label={`Resultado da etapa: ${s.tool}`} />
        <p className="lw__note" aria-live="polite">
          {s.explain}
        </p>
      </div>
    </section>
  );
}
