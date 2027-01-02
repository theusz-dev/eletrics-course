/*
 * Lesson 48.7: C snippets rewritten in C++17 and C++20. Try the mistake in
 * each version.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { TRECHOS } from './moderno';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

export default function CppModerno() {
  const titleId = useId();
  const [id, setId] = useState(TRECHOS[0]!.id);
  const [tentou, setTentou] = useState(false);
  const t = TRECHOS.find((x) => x.id === id)!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">C++17 e C++20</p>
        <h3 className="lw__title" id={titleId}>
          Trechos em C reescritos em C++ moderno
        </h3>
        <p className="lw__lead">
          Quatro situações do dia a dia. Veja o C e o C++ lado a lado e cometa o mesmo erro nos
          dois.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Recurso">
          {TRECHOS.map((x) => (
            <button
              key={x.id}
              type="button"
              className="lw__btn"
              aria-pressed={x.id === id}
              onClick={() => {
                setId(x.id);
                setTentou(false);
              }}
            >
              {x.recurso}
            </button>
          ))}
        </div>
        <p className="lw__note">
          <strong>{t.problema}.</strong> Padrão: {t.padrao}.
        </p>
        <div className="emb__lang">
          <p className="emb__lang-tag" aria-hidden="true">
            C
          </p>
          <CodeListing code={t.c} label="Em C" />
        </div>
        <div className="emb__lang">
          <p className="emb__lang-tag" aria-hidden="true">
            C++
          </p>
          <CodeListing code={t.cpp} label="Em C++" />
        </div>
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setTentou(true)}>
          {t.tentativa}
        </button>
        {tentou && (
          <div aria-live="polite" data-tentou={t.id}>
            <p className="lw__status lw__status--danger">
              <span className="lw__status-dot" aria-hidden="true" />
              Em C: {t.emC}
            </p>
            <p className="lw__status lw__status--ok">
              <span className="lw__status-dot" aria-hidden="true" />
              Em C++: {t.emCpp}
            </p>
            <p className="lw__note">
              <strong>Custo:</strong> {t.custo}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
