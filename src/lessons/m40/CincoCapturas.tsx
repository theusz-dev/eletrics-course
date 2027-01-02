/*
 * Lesson 40.7: five logic analyzer captures, each with a defect to name.
 */
import { useId, useState } from 'react';
import LogicAnalyzer from '../embarcados/LogicAnalyzer';
import { CASES } from './analisador';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

export default function CincoCapturas() {
  const titleId = useId();
  const selId = useId();
  const [k, setK] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const c = CASES[k]!;
  const chosen = answers[c.id];
  const solved = CASES.filter((x) => answers[x.id] === x.answer).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Analisador lógico</p>
        <h3 className="lw__title" id={titleId}>
          Cinco capturas com defeito
        </h3>
        <p className="lw__lead">
          Cada captura veio de uma placa com um problema. Leia o contexto, olhe os sinais e diga o
          que está errado.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field" htmlFor={selId}>
          <span className="lw__legend">Captura</span>
          <select id={selId} value={k} onChange={(e) => setK(Number(e.target.value))}>
            {CASES.map((x, i) => (
              <option key={x.id} value={i}>
                {x.title}
                {answers[x.id] === x.answer ? ' (resolvida)' : ''}
              </option>
            ))}
          </select>
        </label>
        <p className="lw__note">{c.context}</p>
        <LogicAnalyzer
          traces={c.capture.traces}
          annotations={c.capture.annotations}
          dt={c.capture.dt}
          label={c.title}
          scale={2}
        />
        <fieldset className="lw__group">
          <legend className="lw__legend">O que está errado?</legend>
          <div className="lw__choices lw__choices--stack">
            {c.options.map((o, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`captura-${c.id}`}
                  checked={chosen === i}
                  onChange={() => setAnswers((a) => ({ ...a, [c.id]: i }))}
                />
                {o}
              </label>
            ))}
          </div>
        </fieldset>
        {chosen !== undefined && (
          <p
            className={`lw__status ${chosen === c.answer ? 'lw__status--ok' : 'lw__status--warn'}`}
            aria-live="polite"
            data-diagnostico={chosen === c.answer ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {chosen === c.answer
              ? c.explain
              : 'Ainda não. Olhe a largura dos bits, as bordas e o que o decodificador escreveu em cada trecho.'}
          </p>
        )}
        <p className="lw__note" data-resolvidas={solved}>
          Resolvidas: {solved} de {CASES.length}
        </p>
      </div>
    </section>
  );
}
