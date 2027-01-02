/*
 * Lesson 45.7: a mock technical interview. One question at a time; after
 * answering, the explanation and what a good spoken answer covers.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { ORDEM, PERGUNTAS, corrigir } from './entrevista';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

export default function SimuladoEntrevista() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [respostas, setRespostas] = useState<Record<number, number>>({});
  const p = PERGUNTAS[k]!;
  const escolhida = respostas[k];
  const c = corrigir(respostas);
  const fim = c.respondidas === PERGUNTAS.length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Entrevista técnica</p>
        <h3 className="lw__title" id={titleId}>
          Simulado de entrevista de firmware
        </h3>
        <p className="lw__lead">
          Dez perguntas que aparecem em entrevistas reais. Antes de escolher, responda em voz alta,
          como se estivesse na frente do entrevistador. Depois compare com o que ele quer ouvir.
        </p>
      </div>
      <div className="lw__body">
        <p className="lw__note" data-pergunta={k + 1}>
          Pergunta {k + 1} de {PERGUNTAS.length} · {p.tema}
        </p>
        <p className="m45__pergunta">{p.enunciado}</p>
        {p.codigo && <CodeListing code={p.codigo} label="Código da pergunta" />}
        <fieldset className="lw__group">
          <legend className="lw__sr">Alternativas</legend>
          <div className="lw__choices lw__choices--stack">
            {ORDEM[k]!.map((i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-${k}`}
                  checked={escolhida === i}
                  onChange={() => setRespostas((r) => ({ ...r, [k]: i }))}
                />
                {p.opcoes[i]}
              </label>
            ))}
          </div>
        </fieldset>
        {escolhida !== undefined && (
          <div className="lw__output" aria-live="polite">
            <p
              className={`lw__status ${escolhida === 0 ? 'lw__status--ok' : 'lw__status--danger'}`}
              data-correcao={escolhida === 0 ? 'certo' : 'errado'}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {escolhida === 0 ? 'Certo. ' : 'Não é essa. '}
              {p.explicacao}
            </p>
            <p className="lw__note">
              <strong>O que o entrevistador quer ouvir:</strong> {p.resposta}
            </p>
          </div>
        )}
        <div className="m45__buttons">
          <button type="button" className="lw__btn" disabled={k === 0} onClick={() => setK(k - 1)}>
            Anterior
          </button>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={k === PERGUNTAS.length - 1}
            onClick={() => setK(k + 1)}
          >
            Próxima
          </button>
        </div>
        <p
          className={`lw__status ${fim && c.acertos >= 8 ? 'lw__status--ok' : 'lw__status--warn'}`}
          data-acertos={c.acertos}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {c.acertos} de {c.respondidas} certas
          {c.revisar.length ? `. Revise: ${c.revisar.join(', ')}.` : '.'}
          {fim && c.acertos >= 8 ? ' Bom nível para uma entrevista de júnior.' : ''}
        </p>
      </div>
    </section>
  );
}
