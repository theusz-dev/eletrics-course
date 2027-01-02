/*
 * Lesson 41.8: match each newcomer question to the document that answers it.
 */
import { useId, useState } from 'react';
import { ARTIFACTS, QUESTIONS, totalMinutesWithout, type Artifact } from './documentacao';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m41.css';

export default function PerguntasDoNovato() {
  const titleId = useId();
  const base = useId();
  const [ans, setAns] = useState<Record<string, Artifact | undefined>>({});
  const right = QUESTIONS.filter((q) => ans[q.id] === q.answer).length;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Documentação</p>
        <h3 className="lw__title" id={titleId}>
          A primeira semana de quem chega no projeto
        </h3>
        <p className="lw__lead">
          Cinco perguntas que todo novato faz. Diga que documento responde cada uma e compare com o
          caminho sem documentação.
        </p>
      </div>
      <div className="lw__body">
        {QUESTIONS.map((q) => {
          const a = ans[q.id];
          const id = `${base}-${q.id}`;
          return (
            <div key={q.id} className="m41__card" data-pergunta={q.id}>
              <h4>{q.ask}</h4>
              <label className="lw__field" htmlFor={id}>
                <span className="lw__legend">Documento que responde</span>
                <select
                  id={id}
                  value={a ?? ''}
                  onChange={(e) => setAns((x) => ({ ...x, [q.id]: e.target.value as Artifact }))}
                >
                  <option value="">Escolha…</option>
                  {ARTIFACTS.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.label}
                    </option>
                  ))}
                </select>
              </label>
              {a && (
                <div data-certo={a === q.answer ? 'sim' : 'nao'}>
                  {a === q.answer ? (
                    <>
                      <p className="lw__status lw__status--ok">
                        <span className="lw__status-dot" aria-hidden="true" />
                        <span>Certo. O que está escrito lá:</span>
                      </p>
                      <p className="emb__mono m41__muted">{q.snippet}</p>
                      <p className="m41__muted">
                        Sem ele: {q.withoutDocs} (cerca de {formatNumber(q.minutesWithout, 0)} min)
                      </p>
                    </>
                  ) : (
                    <p className="lw__status lw__status--warn">
                      <span className="lw__status-dot" aria-hidden="true" />
                      <span>
                        Esse documento existe, mas não é onde essa resposta costuma morar.
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <p className="lw__note" data-acertos={right}>
          {right} de {QUESTIONS.length}. Sem documentação, as cinco respostas custam cerca de{' '}
          {formatNumber(totalMinutesWithout() / 60, 0)} horas de alguém, e a do I2C pode custar um
          recall.
        </p>
      </div>
    </section>
  );
}
