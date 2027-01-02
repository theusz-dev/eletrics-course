/*
 * Lesson 45.8: self-assessment rubric of the final project.
 */
import { useId, useState } from 'react';
import { CRITERIOS, avaliarProjeto } from './rubrica';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

export default function RubricaProjetoFinal() {
  const titleId = useId();
  const [niveis, setNiveis] = useState<Record<string, number>>({});
  const nota = avaliarProjeto(niveis);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Critérios de avaliação</p>
        <h3 className="lw__title" id={titleId}>
          Autoavaliação do projeto final
        </h3>
        <p className="lw__lead">
          Para cada critério, marque o nível que o seu projeto já atinge de verdade, com prova no
          repositório. Volte aqui a cada etapa.
        </p>
      </div>
      <div className="lw__body">
        {CRITERIOS.map((c) => {
          const n = niveis[c.id] ?? 0;
          return (
            <fieldset key={c.id} className="lw__group">
              <legend className="lw__legend">
                {c.nome}
                {c.obrigatorio ? ' (obrigatório)' : ''}
              </legend>
              <div className="lw__choices lw__choices--stack">
                {(['Ainda não tem', ...c.niveis] as const).map((t, i) => (
                  <label key={i} className="lw__choice">
                    <input
                      type="radio"
                      name={`${titleId}-${c.id}`}
                      checked={n === i}
                      onChange={() => setNiveis((x) => ({ ...x, [c.id]: i }))}
                    />
                    {i}. {t}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
        <div className="emb__tiles">
          <div className={`emb__tile ${nota.pronto ? 'emb__tile--ok' : 'emb__tile--warn'}`}>
            <span>Pontos</span>
            <strong data-pontos={nota.pontos}>
              {nota.pontos} de {nota.maximo}
            </strong>
          </div>
        </div>
        <p
          className={`lw__status ${nota.pronto ? 'lw__status--ok' : 'lw__status--warn'}`}
          aria-live="polite"
          data-pronto={nota.pronto ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {nota.pronto
            ? 'Pronto para ser o projeto principal do portfólio. Cada nível 3 vira assunto de entrevista.'
            : `Falta chegar ao nível 2 em: ${nota.faltam.map((f) => f.nome).join(', ')}.`}
        </p>
      </div>
    </section>
  );
}
