/*
 * Lesson 47.1: five products; pick microcontroller, Linux or both, and read
 * why. The deciding requirements are listed with each product.
 */
import { useId, useState } from 'react';
import { acertos, PLATAFORMAS, PRODUTOS, type Plataforma } from './plataforma';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

export default function ComparadorDePlataforma() {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [resp, setResp] = useState<Partial<Record<string, Plataforma>>>({});
  const p = PRODUTOS[k]!;
  const escolha = resp[p.id];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Microcontrolador ou Linux</p>
        <h3 className="lw__title" id={titleId}>
          Escolha a plataforma de cinco produtos
        </h3>
        <p className="lw__lead">
          Para cada produto, leia o que ele precisa fazer e escolha onde o firmware vai rodar. A
          explicação aparece depois da escolha.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Produto">
          {PRODUTOS.map((q, i) => (
            <button
              key={q.id}
              type="button"
              className="lw__btn"
              aria-pressed={i === k}
              onClick={() => setK(i)}
            >
              {i + 1}. {q.nome}
              {resp[q.id] ? (resp[q.id] === q.certo ? ' ✓' : ' ✗') : ''}
            </button>
          ))}
        </div>
        <p className="lw__note">
          <strong>{p.nome}.</strong> {p.descricao}
        </p>
        <ul className="emb__legend" aria-label="Requisitos que decidem">
          {p.requisitos.map((r) => (
            <li key={r}>• {r}</li>
          ))}
        </ul>
        <fieldset className="lw__group">
          <legend className="lw__legend">Onde roda?</legend>
          <div className="lw__choices">
            {PLATAFORMAS.map((o) => (
              <label key={o.id} className="lw__choice">
                <input
                  type="radio"
                  name={`plataforma-${p.id}`}
                  checked={escolha === o.id}
                  onChange={() => setResp((r) => ({ ...r, [p.id]: o.id }))}
                />
                {o.nome}
              </label>
            ))}
          </div>
        </fieldset>
        {escolha && (
          <p
            className={`lw__status ${escolha === p.certo ? 'lw__status--ok' : 'lw__status--danger'}`}
            aria-live="polite"
            data-veredito={escolha === p.certo ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {escolha === p.certo ? 'Boa escolha. ' : 'Reveja. '}
            {p.porque[escolha]}
          </p>
        )}
        <p className="lw__note" data-acertos>
          Acertos: {acertos(resp)} de {PRODUTOS.length}
        </p>
      </div>
    </section>
  );
}
